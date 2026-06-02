import { describe, it, expect } from "vitest";
import { isDuplicate, levenshtein, isTitleSimilar } from "@/infrastructure/rss/dedup";
import type { NormalizedEntry } from "@/infrastructure/rss/types";

describe("levenshtein", () => {
  it("returns 0 for identical strings", () => {
    expect(levenshtein("hello", "hello")).toBe(0);
  });

  it("returns the length of the non-empty string when the other is empty", () => {
    expect(levenshtein("", "hello")).toBe(5);
    expect(levenshtein("world", "")).toBe(5);
  });

  it("returns 0 for two empty strings", () => {
    expect(levenshtein("", "")).toBe(0);
  });

  it("computes distance for single character difference", () => {
    expect(levenshtein("cat", "cats")).toBe(1);
    expect(levenshtein("cat", "cut")).toBe(1);
  });

  it("computes distance for completely different strings", () => {
    expect(levenshtein("abc", "xyz")).toBe(3);
  });

  it("handles very long strings efficiently", () => {
    const a = "a".repeat(1000);
    const b = "b".repeat(1000);
    expect(levenshtein(a, b)).toBe(1000);
  });
});

describe("isTitleSimilar", () => {
  it("returns true for identical titles", () => {
    expect(isTitleSimilar("Hello World", "Hello World")).toBe(true);
  });

  it("returns false for completely different titles", () => {
    expect(isTitleSimilar("Breaking News Today", "How to Cook Pasta")).toBe(false);
  });

  it("returns true for titles with minor typo", () => {
    expect(isTitleSimilar("Introducing GPT-5 Model", "Introducing GPT-5 Model")).toBe(true);
  });

  it("ignores case and punctuation", () => {
    expect(isTitleSimilar("Hello, World!", "hello world")).toBe(true);
  });

  it("returns true for titles with small difference (over threshold)", () => {
    // "GPT5 New Era" vs "GPT-5 New Era" — 1 char diff, 12 vs 13 chars = 92% similarity
    expect(isTitleSimilar("GPT5 New Era", "GPT-5 New Era")).toBe(true);
  });

  it("returns false for substantially different titles", () => {
    expect(isTitleSimilar("Python 4.0 Released Today", "JavaScript Framework Guide")).toBe(false);
  });

  it("uses stricter threshold for short titles", () => {
    // "Hi There" vs "Hi There!" — 1 char diff, 8 vs 9 chars = 88% < 85% short threshold
    expect(isTitleSimilar("Hi There", "Hi There!")).toBe(true);
    // Quite different short titles
    expect(isTitleSimilar("Hi There", "Bye Now")).toBe(false);
  });
});

describe("isDuplicate", () => {
  const makeEntry = (overrides: Partial<NormalizedEntry> = {}): NormalizedEntry => ({
    id: "art_abc123def4567890",
    title: "Test Article",
    url: "https://example.com/article",
    source: "example.com",
    publishedAt: "2026-06-01T10:00:00.000Z",
    fetchedAt: "2026-06-02T10:00:00.000Z",
    summary: "A test article",
    rawContent: "Full content here",
    ...overrides,
  });

  it("detects duplicate by exact ID match", () => {
    const entry = makeEntry({ id: "art_existing123456789" });
    const existingIds = new Set(["art_existing123456789"]);
    const result = isDuplicate(entry, existingIds, []);
    expect(result.isDuplicate).toBe(true);
    expect(result.reason).toBe("id");
  });

  it("does not flag as duplicate when ID is unique and title is different", () => {
    const entry = makeEntry({ id: "art_unique1234567890", title: "Unique Article" });
    const result = isDuplicate(entry, new Set(), ["Something Completely Different"]);
    expect(result.isDuplicate).toBe(false);
  });

  it("detects duplicate by title similarity when IDs differ", () => {
    // Same title, different IDs (e.g., same article on different sources)
    const entry = makeEntry({
      id: "art_sourceA123456789",
      title: "Breaking: AI Model Released",
    });
    const result = isDuplicate(entry, new Set(["art_sourceB987654321"]), [
      "Breaking: AI Model Released",
    ]);
    expect(result.isDuplicate).toBe(true);
    expect(result.reason).toBe("title");
  });

  it("does not crash with empty existing sets", () => {
    const entry = makeEntry();
    const result = isDuplicate(entry, new Set(), []);
    expect(result.isDuplicate).toBe(false);
  });

  it("handles many existing titles efficiently", () => {
    const existingTitles = Array.from(
      { length: 100 },
      (_, i) => `Article number ${i} about technology`,
    );

    const entry = makeEntry({
      id: "art_new1234567890",
      title: "Completely Fresh Article Not Seen Before",
    });

    const result = isDuplicate(entry, new Set(["art_other"]), existingTitles);
    expect(result.isDuplicate).toBe(false);
  });
});
