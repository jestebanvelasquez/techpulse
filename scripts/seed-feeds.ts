/**
 * Seed the feeds table from config/seed-feeds.ts.
 *
 * Usage: npx tsx scripts/seed-feeds.ts
 */
import { getDb } from "@/infrastructure/db";
import { feeds } from "@/infrastructure/db/schema";
import { logger } from "@/observability/logger";
import { SEED_FEEDS, generateFeedId } from "@/config/seed-feeds";

async function main() {
  const db = getDb();

  logger.info(`Seeding ${SEED_FEEDS.length} feeds...`);

  let inserted = 0;
  let skipped = 0;

  for (const feed of SEED_FEEDS) {
    try {
      const id = generateFeedId(feed.url);
      db.insert(feeds)
        .values({
          id,
          name: feed.name,
          url: feed.url,
          category: feed.category,
          active: feed.active,
          lastFetchedAt: null,
          etag: null,
        })
        .onConflictDoNothing()
        .run();
      inserted++;
      logger.info(`  ✓ ${feed.name} (active: ${feed.active})`);
    } catch (error) {
      logger.warn(`  ✗ Failed to insert ${feed.name}`, {
        error: error instanceof Error ? error.message : String(error),
      });
      skipped++;
    }
  }

  logger.info(`Done: ${inserted} inserted, ${skipped} skipped/errors`);
}

main().catch((error) => {
  console.error("Seed script failed:", error);
  process.exit(1);
});
