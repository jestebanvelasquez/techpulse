/**
 * Backfill topics for articles ingested before classification was added.
 *
 * Usage: npx tsx scripts/backfill-topics.ts
 */
import { getDb } from "@/infrastructure/db";
import { articles, articleTopics } from "@/infrastructure/db/schema";
import { classifyArticle } from "@/domain/classify/keyword-rules";
import { logger } from "@/observability/logger";
import { sql } from "drizzle-orm";

async function main() {
  const db = getDb();

  // Find articles that have no topics yet
  const untopiced = db
    .select({ id: articles.id, title: articles.title, rawContent: articles.rawContent })
    .from(articles)
    .where(sql`${articles.id} NOT IN (SELECT article_id FROM article_topics)`)
    .all();

  logger.info(`Found ${untopiced.length} articles without topics`);

  let classified = 0;
  let totalTopics = 0;

  for (const article of untopiced) {
    const result = classifyArticle(article.title, article.rawContent);

    for (const topic of result.topics) {
      db.insert(articleTopics).values({ articleId: article.id, topic }).run();
      totalTopics++;
    }

    classified++;
    if (classified % 100 === 0) {
      logger.info(`Progress: ${classified}/${untopiced.length} articles`);
    }
  }

  logger.info(`Done: ${classified} articles classified, ${totalTopics} topics assigned`);
}

main().catch((error) => {
  console.error("Backfill failed:", error);
  process.exit(1);
});
