import { getDb } from "@/infrastructure/db";
import { articles, articleTopics } from "@/infrastructure/db/schema";
import { enrichWithAI } from "@/infrastructure/ai/anthropic-client";
import { flags } from "@/config/flags";
import { env } from "@/config/env";
import { logger } from "@/observability/logger";
import { eq } from "drizzle-orm";

const ALLOWED_TOPICS = [
  "llm",
  "python",
  "agentic",
  "deployment",
  "architecture",
  "ml",
  "devops",
  "general",
] as const;

export interface EnrichResult {
  summary: string;
  topics: string[];
}

/**
 * Enrich a single article with AI summary and refined topics.
 *
 * - If flag OFF → returns null (no-op)
 * - If already aiEnriched → returns null (idempotent)
 * - If daily limit reached → returns null
 * - If API fails → returns null (fallback to existing data)
 * - On success → updates article + article_topics, returns result
 *
 * Never throws.
 */
export async function enrichArticle(articleId: string): Promise<EnrichResult | null> {
  // Flag check
  if (!flags.aiEnrichEnabled) {
    return null;
  }

  const db = getDb();

  try {
    // Get article
    const article = db.select().from(articles).where(eq(articles.id, articleId)).get();

    if (!article) {
      logger.warn("Article not found for enrichment", { articleId });
      return null;
    }

    // Idempotency check
    if (article.aiEnriched) {
      return null;
    }

    // Daily limit check
    const rows = db.all<{ count: number }>(
      `SELECT COUNT(*) as count FROM articles WHERE ai_enriched = 1 AND date(fetched_at) = date('now')`,
    );
    if (Number(rows[0]?.count ?? 0) >= env.AI_DAILY_ENRICH_LIMIT) {
      logger.warn("Daily enrichment limit reached", {
        limit: env.AI_DAILY_ENRICH_LIMIT,
      });
      return null;
    }

    // Call AI
    const result = await enrichWithAI(article.title, article.rawContent);

    if (!result) {
      // AI failed — fallback to existing data (no-op)
      logger.info("AI enrichment returned no result (fallback)", {
        articleId,
      });
      return null;
    }

    // Validate topics against allowed list
    const validTopics = result.topics.filter((t) =>
      ALLOWED_TOPICS.includes(t as (typeof ALLOWED_TOPICS)[number]),
    );

    // Update article
    db.update(articles)
      .set({
        summary: result.summary,
        aiEnriched: true,
      })
      .where(eq(articles.id, articleId))
      .run();

    // Update topics (delete existing + insert AI-refined topics)
    db.delete(articleTopics).where(eq(articleTopics.articleId, articleId)).run();

    for (const topic of validTopics.length > 0 ? validTopics : ["general"]) {
      db.insert(articleTopics).values({ articleId: article.id, topic }).run();
    }

    logger.info("Article enriched", {
      articleId,
      summaryLength: result.summary.length,
      topics: validTopics,
    });

    return { summary: result.summary, topics: validTopics };
  } catch (error) {
    logger.error("Enrichment error", {
      articleId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
