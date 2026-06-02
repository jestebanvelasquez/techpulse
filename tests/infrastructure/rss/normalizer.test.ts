import { describe, it, expect } from "vitest";
import { normalizeEntry } from "@/infrastructure/rss/normalizer";
import type { ParsedEntry } from "@/infrastructure/rss/types";

describe("normalizeEntry", () => {
  it("generates a stable ID from the URL", () => {
    const entry: ParsedEntry = {
      title: "Test Article",
      link: "https://example.com/article",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.id).toMatch(/^art_[a-f0-9]{16}$/);

    // Same URL should produce the same ID
    const result2 = normalizeEntry(entry);
    expect(result2.id).toBe(result.id);
  });

  it("strips UTM tracking parameters from the URL", () => {
    const entry: ParsedEntry = {
      title: "Tracked Article",
      link: "https://example.com/article?utm_source=twitter&utm_medium=social&foo=bar",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.url).toBe("https://example.com/article?foo=bar");
    expect(result.url).not.toContain("utm_source");
    expect(result.url).not.toContain("utm_medium");
  });

  it("strips fbclid, gclid, and ref tracking params", () => {
    const entry: ParsedEntry = {
      title: "FB Article",
      link: "https://example.com/post?id=123&fbclid=abc123&gclid=def456&ref=newsletter",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.url).toBe("https://example.com/post?id=123");
    expect(result.url).not.toContain("fbclid");
    expect(result.url).not.toContain("gclid");
    expect(result.url).not.toContain("ref");
  });

  it("removes trailing slash from URL", () => {
    const entry: ParsedEntry = {
      title: "Trailing Slash",
      link: "https://example.com/article/",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.url).toBe("https://example.com/article");
  });

  it("prefers isoDate over pubDate", () => {
    const entry: ParsedEntry = {
      title: "Date Test",
      link: "https://example.com/date",
      pubDate: "Sun, 01 Jun 2025 00:00:00 GMT",
      isoDate: "2026-06-02T10:00:00.000Z",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.publishedAt).toBe("2026-06-02T10:00:00.000Z");
  });

  it("falls back to pubDate when isoDate is missing", () => {
    const entry: ParsedEntry = {
      title: "PubDate Fallback",
      link: "https://example.com/pubdate",
      pubDate: "Mon, 01 Jun 2025 12:00:00 GMT",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.publishedAt).toContain("2025");
  });

  it("uses current date when no date is available", () => {
    const entry: ParsedEntry = {
      title: "No Date",
      link: "https://example.com/nodate",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    // Should be a valid ISO date close to now
    expect(() => new Date(result.publishedAt)).not.toThrow();
  });

  it("strips HTML tags from summary", () => {
    const entry: ParsedEntry = {
      title: "HTML Summary",
      link: "https://example.com/html-summary",
      summary: "<p>Hello <strong>world</strong> &amp; friends</p>",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.summary).toBe("Hello world & friends");
    expect(result.summary).not.toContain("<p>");
    expect(result.summary).not.toContain("<strong>");
  });

  it("uses contentSnippet as fallback for summary", () => {
    const entry: ParsedEntry = {
      title: "Snippet Fallback",
      link: "https://example.com/snippet",
      contentSnippet: "This is a snippet without HTML.",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.summary).toBe("This is a snippet without HTML.");
  });

  it("returns null summary when no content is available", () => {
    const entry: ParsedEntry = {
      title: "Null Summary",
      link: "https://example.com/null-summary",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.summary).toBeNull();
  });

  it("trims whitespace from title", () => {
    const entry: ParsedEntry = {
      title: "  Spaced Title  ",
      link: "https://example.com/spaced",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.title).toBe("Spaced Title");
  });

  it("falls back to (untitled) for empty title", () => {
    const entry: ParsedEntry = {
      title: "",
      link: "https://example.com/untitled",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.title).toBe("(untitled)");
  });

  it("outputs ISO 8601 dates for fetchedAt", () => {
    const entry: ParsedEntry = {
      title: "ISO Check",
      link: "https://example.com/iso",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it("uses specific fetchedAt when provided", () => {
    const fixedDate = "2026-01-15T12:00:00.000Z";
    const entry: ParsedEntry = {
      title: "Fixed Date",
      link: "https://example.com/fixed",
      source: "example.com",
    };

    const result = normalizeEntry(entry, { fetchedAt: fixedDate });
    expect(result.fetchedAt).toBe(fixedDate);
  });

  it("handles URLs with invalid format gracefully", () => {
    const entry: ParsedEntry = {
      title: "Bad URL",
      link: "not-a-valid-url",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.url).toBe("not-a-valid-url");
  });

  it("populates rawContent from content, snippet, summary, or title", () => {
    const entry: ParsedEntry = {
      title: "Content Test",
      link: "https://example.com/content",
      content: "Full content here",
      summary: "Brief summary",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.rawContent).toBe("Full content here");
  });

  it("falls back rawContent to title when no content fields exist", () => {
    const entry: ParsedEntry = {
      title: "Just Title",
      link: "https://example.com/just-title",
      source: "example.com",
    };

    const result = normalizeEntry(entry);
    expect(result.rawContent).toBe("Just Title");
  });
});
