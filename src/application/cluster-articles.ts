/**
 * Cross-source article clustering module.
 *
 * Groups articles from different sources that cover the same news event
 * into clusters. Uses token-overlap (Jaccard similarity) on normalized
 * titles within a configurable time window. More lenient than the dedup
 * module's Levenshtein-based approach, which is designed to catch
 * near-identical titles from the same feed.
 *
 * Never throws — returns empty results on error.
 */
import { getDb } from "@/infrastructure/db";
import { logger } from "@/observability/logger";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface ArticleCluster {
  /** Stable identifier: the canonical article's ID (shortest title in cluster). */
  clusterId: string;
  /** Ordered by publishedAt descending. */
  articles: string[];
  /** Best (shortest) title among clustered articles. */
  title: string;
  /** Source of the best title. */
  source: string;
  /** Earliest published date among clustered articles. */
  publishedAt: string;
  /** Best (longest) summary among clustered articles. */
  summary: string | null;
}

interface ArticleRow {
  id: string;
  title: string;
  source: string;
  published_at: string;
  summary: string | null;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

/**
 * Maximum hours between two articles for them to be considered
 * part of the same news event.
 */
const TIME_WINDOW_HOURS = 48;

// ─── Clustering ────────────────────────────────────────────────────────────────

/**
 * Find and cluster articles that cover the same news event.
 *
 * Returns only clusters with 2+ articles (singletons are discarded).
 * Clusters are ordered by the earliest published article (newest first).
 */
export function findClusters(): ArticleCluster[] {
  const db = getDb();

  try {
    const allArticles = db.$client
      .prepare<unknown[], ArticleRow>(
        `SELECT id, title, source, published_at, summary
         FROM articles
         ORDER BY published_at DESC`,
      )
      .all();

    if (allArticles.length === 0) return [];

    const clusters: ArticleCluster[] = [];
    const assigned = new Set<string>();

    for (let i = 0; i < allArticles.length; i++) {
      const a = allArticles[i]!;
      if (assigned.has(a.id)) continue;

      const cluster: ArticleCluster = {
        clusterId: a.id,
        articles: [a.id],
        title: a.title,
        source: a.source,
        publishedAt: a.published_at,
        summary: a.summary,
      };

      const aDate = new Date(a.published_at).getTime();

      for (let j = i + 1; j < allArticles.length; j++) {
        const b = allArticles[j]!;
        if (assigned.has(b.id)) continue;

        const bDate = new Date(b.published_at).getTime();
        const hoursDiff = Math.abs(aDate - bDate) / (1000 * 60 * 60);

        // Must be within time window
        if (hoursDiff > TIME_WINDOW_HOURS) continue;

        // Check content similarity
        if (isRelatedArticle(a.title, b.title, hoursDiff)) {
          cluster.articles.push(b.id);
          assigned.add(b.id);

          // Pick best title (shorter usually = more canonical)
          if (b.title.length < cluster.title.length) {
            cluster.title = b.title;
            cluster.source = b.source;
          }
          // Pick best published date (earliest)
          if (bDate < new Date(cluster.publishedAt).getTime()) {
            cluster.publishedAt = b.published_at;
          }
          // Pick best summary (longer = more detailed)
          if ((b.summary?.length ?? 0) > (cluster.summary?.length ?? 0)) {
            cluster.summary = b.summary;
          }
        }
      }

      if (cluster.articles.length >= 2) {
        clusters.push(cluster);
      }
    }

    logger.info("Clustering complete", {
      totalArticles: allArticles.length,
      clustersFound: clusters.length,
    });

    return clusters;
  } catch (error) {
    logger.error("Clustering error", {
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

// ─── Similarity ────────────────────────────────────────────────────────────────

/**
 * Determine if two article titles are likely about the same news event.
 *
 * Uses token-overlap (Jaccard similarity) on normalized title tokens,
 * with additional checks for short titles where Jaccard is unreliable.
 *
 * The required similarity threshold increases with time distance:
 * - < 6h apart:   ≥ 0.22 Jaccard (lenient)
 * - < 24h apart:  ≥ 0.28 Jaccard
 * - ≥ 24h apart:  ≥ 0.35 Jaccard (stricter)
 *
 * For very short titles (both ≤ 3 meaningful tokens), at least 2 tokens
 * must overlap to prevent false positives from a single shared common word.
 */
export function isRelatedArticle(titleA: string, titleB: string, hoursDiff: number): boolean {
  const wordsA = extractMeaningfulTokens(titleA);
  const wordsB = extractMeaningfulTokens(titleB);

  if (wordsA.size === 0 || wordsB.size === 0) return false;

  let intersection = 0;
  for (const word of wordsA) {
    if (wordsB.has(word)) intersection++;
  }

  const union = wordsA.size + wordsB.size - intersection;
  const jaccard = union > 0 ? intersection / union : 0;

  // Short-title guard: when both titles have ≤ 3 meaningful tokens, a single
  // overlapping word dominates Jaccard. Require at least 2 shared tokens.
  const bothShort = wordsA.size <= 3 && wordsB.size <= 3;
  if (bothShort && intersection < 2) return false;

  // Higher similarity required for articles far apart in time
  const threshold = hoursDiff < 6 ? 0.22 : hoursDiff < 24 ? 0.28 : 0.35;

  return jaccard >= threshold;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Normalize a title and extract meaningful tokens as a Set.
 *
 * Steps:
 * 1. Lowercase
 * 2. Strip possessive "'s" and "'"
 * 3. Replace hyphens and slashes with spaces (splits "GPT-5" → "gpt 5")
 * 4. Remove remaining non-alphanumeric chars
 * 5. Filter out words ≤ 2 characters, numbers alone, and common stopwords
 * 6. Light stemming for verb-form normalization
 */
function extractMeaningfulTokens(title: string): Set<string> {
  const STOPWORDS = new Set([
    "the",
    "and",
    "for",
    "are",
    "but",
    "not",
    "you",
    "all",
    "can",
    "had",
    "her",
    "was",
    "one",
    "our",
    "out",
    "has",
    "how",
    "new",
    "its",
    "get",
    "use",
    "way",
    "why",
    "say",
    "see",
    "two",
    "may",
    "now",
    "yet",
  ]);

  return new Set(
    normalizeTitle(title)
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w) && !/^\d+$/.test(w))
      .map((w) => stemToken(w)),
  );
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/'s\b/g, "") // strip possessive
    .replace(/'/g, "") // strip remaining apostrophes
    .replace(/[-/]/g, " ") // split hyphenated/slashed terms
    .replace(/[^a-z0-9\s]/g, "") // remove other non-alphanumeric
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Lightweight English stemmer for common suffixes.
 * Helps "Releases" match "Released", "Launches" match "Launch", etc.
 *
 * Strategy:
 * 1. Strip plural/singular 's' (but not 'ss' or short words)
 * 2. Strip verb endings (-ing, -ed, -e)
 *
 * This order ensures "Releases" → "Release" (s-strip) → "Releas" (e-strip)
 * and "Released" → "Releas" (ed-strip, no trailing 's'), producing the same stem.
 *
 * Exceptions: words ending in 'ss' are preserved ("serverless" stays),
 * and words ≤ 4 chars after the first pass are returned as-is.
 */
function stemToken(word: string): string {
  // Step 1: strip trailing 's' (plural/singular verb form)
  // but only if the word is long enough and doesn't end in 'ss'
  const afterS = word.length > 4 && !word.endsWith("ss") ? word.replace(/s$/i, "") : word;

  // Step 2: strip verb endings
  return afterS.replace(/ing$/i, "").replace(/(e|ed)$/i, "");
}

// ─── Related Articles ──────────────────────────────────────────────────────────

interface RelatedArticle {
  id: string;
  title: string;
  source: string;
}

/**
 * Get related articles for a given article (for display).
 *
 * Returns articles from the same cluster excluding the given article.
 * Never throws — returns empty array on error.
 */
export function getRelatedArticles(articleId: string): RelatedArticle[] {
  const db = getDb();

  try {
    const clusters = findClusters();

    for (const cluster of clusters) {
      if (cluster.articles.includes(articleId)) {
        const ids = cluster.articles.filter((id) => id !== articleId);
        if (ids.length === 0) return [];

        const placeholders = ids.map(() => "?").join(",");
        const rows = db.$client
          .prepare<
            unknown[],
            { id: string; title: string; source: string }
          >(`SELECT id, title, source FROM articles WHERE id IN (${placeholders})`)
          .all(...ids);

        return rows.map((r) => ({ id: r.id, title: r.title, source: r.source }));
      }
    }

    return [];
  } catch (error) {
    logger.error("getRelatedArticles error", {
      articleId,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}
