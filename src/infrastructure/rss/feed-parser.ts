import Parser from "rss-parser";
import type { ParsedEntry, FeedFetchResult } from "./types";

const parser = new Parser({
  timeout: 15000,
  headers: {
    "User-Agent": "TechPulse/1.0 (news-aggregator; +https://techpulse.app)",
  },
});

/**
 * Fetch a feed at `url`, optionally passing ETag / If-Modified-Since
 * headers so the server can return 304 (Not Modified).
 *
 * Returns a `FeedFetchResult` — never throws.
 */
export async function fetchAndParseFeed(
  url: string,
  options?: { etag?: string | null; lastModified?: string | null },
): Promise<FeedFetchResult> {
  const feedName = extractFeedName(url);
  const baseResult: Omit<FeedFetchResult, "entries" | "error"> = {
    feedName,
    feedUrl: url,
  };

  try {
    // --- Conditional fetch: check with a HEAD request first ---
    if (options?.etag || options?.lastModified) {
      const headResult = await conditionalHead(url, options);
      if (headResult === "not-modified") {
        return {
          ...baseResult,
          entries: [],
          etag: options.etag,
          lastModified: options.lastModified,
        };
      }
    }

    // --- Parse the feed ---
    const feed = await parser.parseURL(url);
    const items = feed.items ?? [];

    const entries: ParsedEntry[] = items.map((item) => ({
      title: item.title ?? "Untitled",
      link: item.link ?? "",
      content: item.content ?? null,
      contentSnippet: item.contentSnippet ?? null,
      summary: item.summary ?? null,
      pubDate: item.pubDate ?? null,
      isoDate: item.isoDate ?? null,
      source: feedName,
    }));

    return {
      ...baseResult,
      entries,
      etag: options?.etag ?? null,
      lastModified: options?.lastModified ?? null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error fetching feed";
    return {
      ...baseResult,
      entries: [],
      error: message,
    };
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract a human-readable feed name from a URL.
 */
function extractFeedName(url: string): string {
  try {
    const host = new URL(url).hostname;
    return host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Perform a lightweight HEAD/GET check for 304.
 * Returns `"not-modified"` when the server responds 304,
 * otherwise `"modified"`.
 */
async function conditionalHead(
  url: string,
  options: { etag?: string | null; lastModified?: string | null },
): Promise<"modified" | "not-modified"> {
  const headers: Record<string, string> = {
    "User-Agent": "TechPulse/1.0 (news-aggregator; +https://techpulse.app)",
  };

  if (options.etag) {
    headers["If-None-Match"] = options.etag;
  }
  if (options.lastModified) {
    headers["If-Modified-Since"] = options.lastModified;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: controller.signal,
      // Do NOT follow redirects so we can observe the status code
      redirect: "manual",
    });

    if (response.status === 304) {
      return "not-modified";
    }

    // Any other status (including redirects 3xx) means the feed has changed
    // or the conditional headers were not honoured
    return "modified";
  } catch {
    // Network error during the check — we'll let the main parseURL attempt
    // handle it properly with its own error handling
    return "modified";
  } finally {
    clearTimeout(timeoutId);
  }
}
