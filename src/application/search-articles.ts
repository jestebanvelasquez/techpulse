/**
 * Search articles use case.
 *
 * Supports full-text search via FTS5, topic filtering, category filtering,
 * and pagination. Uses raw SQL for FTS5 MATCH since Drizzle doesn't support
 * FTS5 natively. Never throws — returns empty results on error.
 */
import { getDb } from "@/infrastructure/db";
import type { SearchParams, SearchResponse } from "@/application/contracts/search-schemas";
import { emptySearchResponse } from "@/application/contracts/search-schemas";
import { TopicSchema } from "@/domain/schemas";

// FTS5 special characters that need escaping in MATCH queries.
// See https://www.sqlite.org/fts5.html#full_text_query_syntax
const FTS5_SPECIAL = /[^*\w]/g;

/**
 * Sanitize user-provided query text for safe use in an FTS5 MATCH clause.
 *
 * - Strips double-quote characters (they would break the term quoting below).
 * - Removes any non-alphanumeric, non-asterisk characters (FTS5 operators).
 * - Wraps each space-separated term in double quotes so FTS5 treats them
 *   as literal tokens (no implicit OR/NEAR/etc. interpretation).
 */
function sanitizeFts5(input: string): string {
  return input
    .replace(/"/g, "")
    .replace(/'/g, "''")
    .replace(FTS5_SPECIAL, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => `"${term}"`)
    .join(" ");
}

/**
 * Shape of rows returned by the custom SQL queries below.
 */
interface ArticleRow {
  id: string;
  title: string;
  url: string;
  source: string;
  published_at: string;
  summary: string | null;
  ai_enriched: number | boolean;
  quality_score: number;
}

interface CountRow {
  total: number;
}

interface TopicRow {
  topic: string;
}

interface TimestampRow {
  last: string | null;
}

export async function searchArticles(params: SearchParams): Promise<SearchResponse> {
  const db = getDb();
  const offset = (params.page - 1) * params.pageSize;

  try {
    // ── Build WHERE clause dynamically ────────────────────────────────────
    const whereConditions: string[] = [];
    const queryParams: unknown[] = [];

    // Full-text search via FTS5
    if (params.query && params.query.trim().length > 0) {
      const sanitized = sanitizeFts5(params.query.trim());
      if (sanitized.length > 0) {
        whereConditions.push("a.id IN (SELECT id FROM articles_fts WHERE articles_fts MATCH ?)");
        queryParams.push(sanitized);
      }
    }

    // Topic filter
    if (params.topic) {
      whereConditions.push("a.id IN (SELECT article_id FROM article_topics WHERE topic = ?)");
      queryParams.push(params.topic);
    }

    // Category filter (match article source hostname against feed URLs)
    if (params.category) {
      const feedRows = db.$client
        .prepare<
          unknown[],
          { url: string }
        >("SELECT url FROM feeds WHERE category = ? AND active = 1")
        .all(params.category);
      const hosts = feedRows
        .map((r) => {
          try {
            return new URL(r.url).hostname.replace(/^www\./, "");
          } catch {
            return "";
          }
        })
        .filter(Boolean);

      if (hosts.length > 0) {
        whereConditions.push(`a.source IN (${hosts.map(() => "?").join(",")})`);
        queryParams.push(...hosts);
      } else {
        // Category exists but no feeds match — force empty result
        whereConditions.push("1 = 0");
      }
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

    // ── Count total matching articles ─────────────────────────────────────
    const countStmt = db.$client.prepare<unknown[], CountRow>(
      `SELECT COUNT(*) as total FROM articles a ${whereClause}`,
    );
    const countResult = countStmt.all(...queryParams);
    const total = Number(countResult[0]?.total ?? 0);

    if (total === 0) {
      return emptySearchResponse(params);
    }

    // ── Fetch current page ────────────────────────────────────────────────
    const pageStmt = db.$client.prepare<unknown[], ArticleRow>(
      `SELECT a.id, a.title, a.url, a.source, a.published_at, a.summary, a.ai_enriched, a.quality_score
       FROM articles a
       ${whereClause}
       ORDER BY a.quality_score DESC, a.published_at DESC
       LIMIT ? OFFSET ?`,
    );
    const rows = pageStmt.all(...queryParams, params.pageSize, offset);

    // ── Fetch topics for each article (v1: N+1 is acceptable for paginated sets) ─
    const topicStmt = db.$client.prepare<unknown[], TopicRow>(
      "SELECT topic FROM article_topics WHERE article_id = ?",
    );

    const articles = rows.map((row) => {
      const topicRows = topicStmt.all(row.id);
      const topics = topicRows
        .map((t) => TopicSchema.safeParse(t.topic))
        .filter((r) => r.success)
        .map((r) => r.data);

      return {
        id: row.id,
        title: row.title,
        url: row.url,
        source: row.source,
        topics,
        publishedAt: row.published_at,
        summary: row.summary,
        aiEnriched: Boolean(row.ai_enriched),
      };
    });

    // ── Last-updated timestamp ────────────────────────────────────────────
    const tsStmt = db.$client.prepare<[], TimestampRow>(
      "SELECT MAX(fetched_at) as last FROM articles",
    );
    const tsResult = tsStmt.all();

    return {
      articles,
      total,
      page: params.page,
      pageSize: params.pageSize,
      totalPages: Math.ceil(total / params.pageSize),
      lastUpdatedAt: tsResult[0]?.last ?? new Date().toISOString(),
    };
  } catch (error) {
    console.error("Search error:", error);
    return emptySearchResponse(params);
  }
}
