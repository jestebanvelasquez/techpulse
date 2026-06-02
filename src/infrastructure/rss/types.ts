/**
 * Shared contracts for the RSS ingest pipeline.
 *
 * feed-parser → ParsedEntry[]
 * normalizer  → NormalizedEntry[]
 * dedup       → filters against DB
 * ingest-feeds → orchestrates all three
 */

/** Raw parsed entry from RSS/Atom feed before normalization. */
export interface ParsedEntry {
  title: string;
  link: string;
  content?: string | null;
  contentSnippet?: string | null;
  summary?: string | null;
  pubDate?: string | null;
  isoDate?: string | null;
  /** Source feed identifier (name or id). */
  source: string;
}

/** Fully normalized entry ready for DB persistence. */
export interface NormalizedEntry {
  id: string; // stable hash of canonical url
  title: string;
  url: string; // canonical url, tracking params stripped
  source: string;
  publishedAt: string; // ISO 8601
  fetchedAt: string; // ISO 8601
  summary: string | null; // cleaned HTML, raw description as fallback
  rawContent: string;
}

/** Result of fetching a single feed. */
export interface FeedFetchResult {
  feedName: string;
  feedUrl: string;
  entries: ParsedEntry[];
  etag?: string | null;
  lastModified?: string | null;
  error?: string | null;
}

/** Overall result of an ingest cycle. */
export interface IngestReport {
  feedsAttempted: number;
  feedsSucceeded: number;
  feedsFailed: number;
  feedsDeactivated: number;
  entriesFound: number;
  entriesInserted: number;
  entriesDuplicate: number;
  entriesClassified: number;
  entriesEnriched: number;
  errors: Array<{ feed: string; error: string }>;
  durationMs: number;
}
