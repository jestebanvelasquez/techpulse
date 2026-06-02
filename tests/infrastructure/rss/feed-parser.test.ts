import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Parser from "rss-parser";

/**
 * Test the RSS/Atom parsing via rss-parser using fixture XML files.
 *
 * These tests verify that rss-parser correctly handles the feed formats
 * TechPulse will encounter in production, mapping fields to the expected
 * ParsedEntry interface.
 */

const rssParser = new Parser();

describe("RSS parser field mapping", () => {
  it("parses RSS 2.0 feed items correctly", async () => {
    const xml = readFileSync(resolve(process.cwd(), "tests/fixtures/sample-rss2.xml"), "utf-8");
    const feed = await rssParser.parseString(xml);

    expect(feed.title).toBe("Test AI Blog");
    expect(feed.items).toHaveLength(3);

    const first = feed.items[0]!;
    expect(first.title).toBe("Introducing GPT-5: A New Era of AI");
    expect(first.link).toBe("https://example-ai-blog.com/gpt5-new-era");
    expect(first.pubDate).toBe("Mon, 02 Jun 2026 09:00:00 GMT");
    expect(first.isoDate).toBeDefined();
    expect(first.contentSnippet).toBeDefined();
    expect(first.contentSnippet).not.toContain("<");
  });

  it("parses Atom feed items correctly", async () => {
    const xml = readFileSync(resolve(process.cwd(), "tests/fixtures/sample-atom.xml"), "utf-8");
    const feed = await rssParser.parseString(xml);

    expect(feed.title).toBe("Test Architecture Blog");
    expect(feed.items).toHaveLength(2);

    const first = feed.items[0]!;
    expect(first.title).toBe("Event-Driven Architecture: Lessons Learned");
    expect(first.link).toBe("https://example-arch-blog.com/event-driven-lessons");
    expect(first.isoDate).toBe("2026-06-01T08:00:00.000Z");
    // Atom entries have summary and content
    expect(first.summary).toBeDefined();
  });

  it("returns empty items array for feed with no entries", async () => {
    const xml = readFileSync(resolve(process.cwd(), "tests/fixtures/empty-feed.xml"), "utf-8");
    const feed = await rssParser.parseString(xml);
    expect(feed.items).toHaveLength(0);
    expect(feed.title).toBe("Empty Test Feed");
  });

  it("rss-parser normalizes item fields consistently", async () => {
    const xml = readFileSync(resolve(process.cwd(), "tests/fixtures/sample-rss2.xml"), "utf-8");
    const feed = await rssParser.parseString(xml);

    for (const item of feed.items) {
      // Every item should have these fields available
      expect(item).toHaveProperty("title");
      expect(item).toHaveProperty("link");
      expect(item).toHaveProperty("pubDate");
      // isoDate may be null if parsing fails
      expect(item).toHaveProperty("isoDate");
    }

    // The item with content:encoded should have content and contentSnippet
    const contentItem = feed.items.find((i) => i.title?.includes("GPT-5"))!;
    expect(contentItem.content).toBeDefined();
    expect(contentItem.content).toContain("GPT-5");
    expect(contentItem.contentSnippet).toBeDefined();
    expect(contentItem.contentSnippet).toContain("GPT-5");
  });
});
