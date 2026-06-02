import type { NormalizedEntry } from "./types";

/**
 * Check whether a normalized entry is a duplicate of an already-persisted
 * article, comparing by ID (stable hash of canonical URL) and by title
 * similarity (Levenshtein-based fuzzy match).
 */
export function isDuplicate(
  entry: NormalizedEntry,
  existingIds: Set<string>,
  existingTitles: string[],
): { isDuplicate: boolean; reason?: "id" | "title" } {
  // 1. Exact ID match (fast path)
  if (existingIds.has(entry.id)) {
    return { isDuplicate: true, reason: "id" };
  }

  // 2. Fuzzy title match (slower path)
  for (const existingTitle of existingTitles) {
    if (isTitleSimilar(entry.title, existingTitle)) {
      return { isDuplicate: true, reason: "title" };
    }
  }

  return { isDuplicate: false };
}

/**
 * Compute Levenshtein distance between two strings.
 * Uses 2-row optimization for O(n) memory.
 */
export function levenshtein(a: string, b: string): number {
  const aLen = a.length;
  const bLen = b.length;

  // Handle empty strings
  if (aLen === 0) return bLen;
  if (bLen === 0) return aLen;

  // Ensure b is the shorter string for memory efficiency
  if (aLen < bLen) {
    // Swap so we iterate over the shorter one
    return levenshtein(b, a);
  }

  // prevRow corresponds to the previous 'row' [0..aLen]
  const prevRow = new Array<number>(aLen + 1);
  const currRow = new Array<number>(aLen + 1);

  // Initialize first row (0 comparisons with empty string)
  for (let j = 0; j <= aLen; j++) {
    prevRow[j] = j;
  }

  for (let i = 1; i <= bLen; i++) {
    currRow[0] = i;

    for (let j = 1; j <= aLen; j++) {
      const cost = b[i - 1] === a[j - 1] ? 0 : 1;
      currRow[j] = Math.min(
        prevRow[j - 1]! + cost, // substitution
        prevRow[j]! + 1, // deletion
        currRow[j - 1]! + 1, // insertion
      );
    }

    // Swap rows
    for (let j = 0; j <= aLen; j++) {
      prevRow[j] = currRow[j]!;
    }
  }

  return prevRow[aLen]!;
}

/**
 * Check whether two normalized title strings are similar enough to be
 * considered duplicates, based on Levenshtein distance as a percentage of
 * the longer title's length.
 *
 * Thresholds:
 * - Short titles (< 10 chars): require >= 85% similarity
 * - Longer titles (>= 10 chars): require >= 75% similarity
 */
export function isTitleSimilar(candidate: string, existing: string, threshold?: number): boolean {
  const normA = normalizeForComparison(candidate);
  const normB = normalizeForComparison(existing);

  const maxLen = Math.max(normA.length, normB.length);
  if (maxLen === 0) return true; // both empty

  const distance = levenshtein(normA, normB);
  const similarity = 1 - distance / maxLen;

  const effectiveThreshold =
    threshold ?? (maxLen < 10 ? SIMILARITY_THRESHOLD_SHORT : SIMILARITY_THRESHOLD_LONG);

  return similarity >= effectiveThreshold;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SIMILARITY_THRESHOLD_SHORT = 0.85;
const SIMILARITY_THRESHOLD_LONG = 0.75;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Normalize a string for comparison: lowercase, trim, collapse whitespace,
 * remove common punctuation.
 */
function normalizeForComparison(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[.,!?;:'"()[\]]/g, "")
    .replace(/\s+/g, " ");
}
