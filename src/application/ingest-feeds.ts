import { getDb } from "@/infrastructure/db";
import { articles, articleTopics, feeds as feedsTable } from "@/infrastructure/db/schema";
import { classifyArticle } from "@/domain/classify/keyword-rules";
import type { IngestReport } from "@/infrastructure/rss/types";
import { fetchAndParseFeed } from "@/infrastructure/rss/feed-parser";
import { normalizeEntry } from "@/infrastructure/rss/normalizer";
import { isDuplicate } from "@/infrastructure/rss/dedup";
import { isAllowedLanguage } from "@/infrastructure/rss/language-filter";
import { detectSpam } from "@/infrastructure/rss/spam-filter";
import { calculateQualityScore } from "@/domain/quality-score";
import { enrichArticle } from "@/application/enrich-article";
import { flags } from "@/config/flags";
import { logger } from "@/observability/logger";
import { eq, sql } from "drizzle-orm";

// ─── Failure tracking ──────────────────────────────────────────────────────────

const feedFailureCount = new Map<string, number>();
const MAX_CONSECUTIVE_FAILURES = 5;

// ─── Public API ────────────────────────────────────────────────────────────────

/**
 * Ingest all active feeds:
 * 1. Fetch + parse each feed
 * 2. Normalize entries
 * 3. Deduplicate against the database
 * 4. Insert new articles
 *
 * Never throws — returns an IngestReport.
 */
export async function ingestFeeds(): Promise<IngestReport> {
  const start = Date.now();
  const report: IngestReport = {
    feedsAttempted: 0,
    feedsSucceeded: 0,
    feedsFailed: 0,
    feedsDeactivated: 0,
    entriesFound: 0,
    entriesInserted: 0,
    entriesDuplicate: 0,
    entriesClassified: 0,
    entriesEnriched: 0,
    errors: [],
    durationMs: 0,
  };

  const db = getDb();

  try {
    // 1. Load active feeds from DB
    const activeFeeds = db.select().from(feedsTable).where(eq(feedsTable.active, true)).all();

    report.feedsAttempted = activeFeeds.length;

    if (activeFeeds.length === 0) {
      logger.info("No active feeds to ingest");
      report.durationMs = Date.now() - start;
      return report;
    }

    logger.info(`Starting ingest for ${activeFeeds.length} active feed(s)`, {
      feedCount: activeFeeds.length,
    });

    // 2. Process each feed
    for (const feed of activeFeeds) {
      await processFeed(feed, db, report);
    }
  } catch (error) {
    // Top-level safety net (should not happen since processFeed has its own
    // try/catch per feed, but protects against unexpected DB errors etc.)
    const message = error instanceof Error ? error.message : "Unexpected ingest error";
    logger.error("Ingest pipeline failed", { error: message });
    report.errors.push({ feed: "__pipeline__", error: message });
  }

  report.durationMs = Date.now() - start;

  // 3. Log summary
  logger.info("Ingest complete", {
    feedsAttempted: report.feedsAttempted,
    feedsSucceeded: report.feedsSucceeded,
    feedsFailed: report.feedsFailed,
    feedsDeactivated: report.feedsDeactivated,
    entriesFound: report.entriesFound,
    entriesInserted: report.entriesInserted,
    entriesDuplicate: report.entriesDuplicate,
    entriesClassified: report.entriesClassified,
    entriesEnriched: report.entriesEnriched,
    durationMs: report.durationMs,
  });

  return report;
}

// ─── Feed Processing ──────────────────────────────────────────────────────────

async function processFeed(
  feed: typeof feedsTable.$inferSelect,
  db: ReturnType<typeof getDb>,
  report: IngestReport,
): Promise<void> {
  const feedLogMeta = { feed: feed.name, feedId: feed.id };

  try {
    logger.info("Fetching feed", feedLogMeta);

    const result = await fetchAndParseFeed(feed.url, {
      etag: feed.etag,
      lastModified: null, // lastModified is not persisted yet
    });

    if (result.error) {
      logger.warn("Feed fetch returned error", {
        ...feedLogMeta,
        error: result.error,
      });

      // Track consecutive failures
      const currentFailures = (feedFailureCount.get(feed.id) ?? 0) + 1;
      feedFailureCount.set(feed.id, currentFailures);

      report.feedsFailed++;

      if (currentFailures >= MAX_CONSECUTIVE_FAILURES) {
        // Deactivate the feed
        db.update(feedsTable).set({ active: false }).where(eq(feedsTable.id, feed.id)).run();
        report.feedsDeactivated++;
        logger.error("Feed deactivated due to consecutive failures", {
          feed: feed.name,
          feedId: feed.id,
          failures: currentFailures,
          maxFailures: MAX_CONSECUTIVE_FAILURES,
        });
      }

      report.errors.push({ feed: feed.name, error: result.error });
      return;
    }

    report.feedsSucceeded++;
    // Reset failure counter on success
    feedFailureCount.delete(feed.id);
    report.entriesFound += result.entries.length;

    if (result.entries.length === 0) {
      logger.info("No new entries (304 or empty feed)", feedLogMeta);

      // Reset failure counter on success (304 still counts as success)
      feedFailureCount.delete(feed.id);

      // Still update the fetch timestamp
      db.update(feedsTable)
        .set({
          lastFetchedAt: sql`(datetime('now'))`,
          etag: result.etag ?? feed.etag,
        })
        .where(eq(feedsTable.id, feed.id))
        .run();

      return;
    }

    logger.info(`Feed returned ${result.entries.length} entry(ies)`, {
      ...feedLogMeta,
      entryCount: result.entries.length,
    });

    // 3. Normalize entries
    const normalizedEntries = result.entries.map((entry) => normalizeEntry(entry));

    // 4. Load existing IDs and titles for dedup
    const existingIds = loadExistingArticleIds(db);
    const existingTitles = loadExistingArticleTitles(db);

    // 5. Deduplicate, filter, classify, and insert
    for (const normalized of normalizedEntries) {
      const dup = isDuplicate(normalized, existingIds, existingTitles);

      if (dup.isDuplicate) {
        report.entriesDuplicate++;
        continue;
      }

      // ── B.1 — Language filter: discard non-EN/ES articles ────────────────
      if (!isAllowedLanguage(normalized.title, normalized.rawContent)) {
        report.entriesDuplicate++;
        continue;
      }

      // ── B.3 — Spam / affiliate filter ────────────────────────────────────
      const spam = detectSpam(normalized.title, normalized.rawContent);
      if (spam.isSpam) {
        logger.warn("Spam detected", { title: normalized.title, reasons: spam.reasons });
        report.entriesDuplicate++;
        continue;
      }

      // ── B.4 — Dev.to quality gate ────────────────────────────────────────
      if (normalized.source.includes("dev.to")) {
        const minContentLength = 100;
        if (
          !normalized.title ||
          normalized.title.length < 15 ||
          (normalized.rawContent?.length ?? 0) < minContentLength
        ) {
          report.entriesDuplicate++;
          continue;
        }
      }

      // ── B.5 — Calculate quality score ────────────────────────────────────
      const qualityScore = calculateQualityScore({
        title: normalized.title,
        rawContent: normalized.rawContent,
        source: normalized.source,
      });

      // Classify the article
      const classification = classifyArticle(normalized.title, normalized.rawContent);

      // Insert article
      db.insert(articles)
        .values({
          id: normalized.id,
          title: normalized.title,
          url: normalized.url,
          source: normalized.source,
          publishedAt: normalized.publishedAt,
          fetchedAt: normalized.fetchedAt,
          summary: normalized.summary,
          rawContent: normalized.rawContent,
          aiEnriched: false,
          qualityScore,
        })
        .onConflictDoUpdate({
          target: articles.id,
          set: {
            title: normalized.title,
            url: normalized.url,
            fetchedAt: normalized.fetchedAt,
            summary: normalized.summary,
            rawContent: normalized.rawContent,
            qualityScore,
          },
        })
        .run();

      // Insert topic assignments (delete existing first, then insert fresh)
      db.delete(articleTopics).where(eq(articleTopics.articleId, normalized.id)).run();

      for (const topic of classification.topics) {
        db.insert(articleTopics)
          .values({
            articleId: normalized.id,
            topic,
          })
          .run();
      }

      // Track the new id for subsequent dedup within this batch
      existingIds.add(normalized.id);

      report.entriesInserted++;
      report.entriesClassified += classification.topics.length;
    }

    // 6. Enrich new articles (only if flag ON)
    if (flags.aiEnrichEnabled) {
      const newArticleIds = normalizedEntries
        .filter((e) => !isDuplicate(e, existingIds, existingTitles).isDuplicate)
        .map((e) => e.id);

      if (newArticleIds.length > 0) {
        logger.info(`Enriching ${newArticleIds.length} new article(s)`, {
          ...feedLogMeta,
          count: newArticleIds.length,
        });

        // Process with limited concurrency
        const CONCURRENCY = 3;
        for (let i = 0; i < newArticleIds.length; i += CONCURRENCY) {
          const batch = newArticleIds.slice(i, i + CONCURRENCY);
          const results = await Promise.all(batch.map((id) => enrichArticle(id)));
          report.entriesEnriched += results.filter((r) => r !== null).length;
        }
      }
    }

    // 7. Update feed metadata
    db.update(feedsTable)
      .set({
        lastFetchedAt: sql`(datetime('now'))`,
        etag: result.etag ?? feed.etag,
      })
      .where(eq(feedsTable.id, feed.id))
      .run();

    logger.info("Feed processed successfully", {
      ...feedLogMeta,
      entriesInserted: report.entriesInserted,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error processing feed";
    logger.error("Error processing feed", { ...feedLogMeta, error: message });
    report.feedsFailed++;
    report.errors.push({ feed: feed.name, error: message });
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function loadExistingArticleIds(db: ReturnType<typeof getDb>): Set<string> {
  const rows = db.select({ id: articles.id }).from(articles).all();
  return new Set(rows.map((r) => r.id));
}

function loadExistingArticleTitles(db: ReturnType<typeof getDb>): string[] {
  const rows = db.select({ title: articles.title }).from(articles).all();
  return rows.map((r) => r.title);
}
