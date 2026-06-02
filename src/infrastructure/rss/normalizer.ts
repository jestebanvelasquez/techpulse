import crypto from "node:crypto";
import type { ParsedEntry, NormalizedEntry } from "./types";

/**
 * Normalize a raw parsed RSS entry into a canonical, cleaned NormalizedEntry.
 *
 * Handles:
 * - Stable ID generation via SHA-256 of canonical URL
 * - Tracking parameter removal from URLs
 * - Canonical date extraction (isoDate > pubDate > now)
 * - HTML tag stripping from summaries
 */
export function normalizeEntry(
  entry: ParsedEntry,
  options?: { fetchedAt?: string },
): NormalizedEntry {
  const now = options?.fetchedAt ?? new Date().toISOString();
  const url = canonicalUrl(entry.link);

  return {
    id: generateStableId(url),
    title: entry.title?.trim() || "(untitled)",
    url,
    source: entry.source,
    publishedAt: extractCanonicalDate(entry),
    fetchedAt: now,
    summary: cleanHtml(entry.summary ?? entry.contentSnippet ?? null),
    rawContent: entry.content ?? entry.contentSnippet ?? entry.summary ?? entry.title ?? "",
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Generate a stable, deterministic article ID from a canonical URL.
 * Uses SHA-256 truncated to 16 hex characters.
 */
function generateStableId(url: string): string {
  const hash = crypto.createHash("sha256").update(url).digest("hex");
  return `art_${hash.slice(0, 16)}`;
}

const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "ref",
  "source",
  "mc_cid",
  "mc_eid",
]);

/**
 * Clean a URL by removing tracking parameters and normalizing.
 */
function canonicalUrl(raw: string): string {
  try {
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key)) {
        url.searchParams.delete(key);
      }
    }
    let result = url.toString();
    // Remove trailing slash (but keep protocol's //)
    if (result.endsWith("/") && !result.endsWith("://")) {
      result = result.slice(0, -1);
    }
    return result;
  } catch {
    // If URL parsing fails, return as-is
    return raw;
  }
}

/**
 * Extract the best available canonical date from a parsed entry.
 * Prefers: isoDate > pubDate (parsed) > current date.
 */
function extractCanonicalDate(entry: ParsedEntry): string {
  if (entry.isoDate) {
    const d = new Date(entry.isoDate);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  if (entry.pubDate) {
    const d = new Date(entry.pubDate);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

const HTML_ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
  "&#x2F;": "/",
  "&#x60;": "`",
  "&#x3D;": "=",
  "&#160;": " ",
  "&nbsp;": " ",
};

/**
 * Strip HTML tags and decode common HTML entities from a string.
 * Returns null if input is null or result is empty.
 */
function cleanHtml(value: string | null): string | null {
  if (value === null || value === undefined) return null;

  const result = value
    // Strip HTML tags
    .replace(/<[^>]*>/g, "")
    // Decode known named entities first
    .replace(
      /&(?:amp|lt|gt|quot|#39|#x27|#x2F|#x60|#x3D|#160|nbsp);/g,
      (match) => HTML_ENTITY_MAP[match] ?? match,
    )
    // Decode numeric entities like &#123;
    .replace(/&#(\d+);/g, (_match, num) => String.fromCodePoint(Number(num)))
    // Decode hex entities like &#x1f;
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .trim();

  if (result.length === 0) return null;
  return result;
}
