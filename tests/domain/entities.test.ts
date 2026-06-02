import { describe, it, expect } from "vitest";
import {
  ArticleSchema,
  FeedSchema,
  TopicSchema,
  CreateArticleInputSchema,
  CreateFeedInputSchema,
} from "@/domain/schemas";
import type { Article, Feed, Topic, CreateArticleInput, CreateFeedInput } from "@/domain/entities";

describe("TopicSchema", () => {
  it("accepts valid topics", () => {
    const validTopics: Topic[] = [
      "llm",
      "python",
      "agentic",
      "deployment",
      "architecture",
      "ml",
      "devops",
      "general",
    ];
    for (const topic of validTopics) {
      expect(TopicSchema.parse(topic)).toBe(topic);
    }
  });

  it("rejects invalid topics", () => {
    expect(() => TopicSchema.parse("javascript")).toThrow();
    expect(() => TopicSchema.parse("")).toThrow();
    expect(() => TopicSchema.parse(123)).toThrow();
  });
});

describe("ArticleSchema", () => {
  const validArticle = {
    id: "abc123def456",
    title: "Claude 4.5 Released",
    url: "https://example.com/claude-4-5",
    source: "Anthropic Blog",
    topics: ["llm", "agentic"] as Topic[],
    publishedAt: new Date("2026-06-01T10:00:00Z"),
    fetchedAt: new Date("2026-06-01T12:00:00Z"),
    summary: "Anthropic released Claude 4.5 with improved reasoning.",
    rawContent: "Full article content here...",
    aiEnriched: false,
  };

  it("parses a valid article", () => {
    const result = ArticleSchema.parse(validArticle);
    expect(result.id).toBe("abc123def456");
    expect(result.title).toBe("Claude 4.5 Released");
    expect(result.topics).toEqual(["llm", "agentic"]);
    expect(result.publishedAt).toBeInstanceOf(Date);
    expect(result.fetchedAt).toBeInstanceOf(Date);
    expect(result.summary).toBe("Anthropic released Claude 4.5 with improved reasoning.");
    expect(result.aiEnriched).toBe(false);
  });

  it("allows null summary", () => {
    const input = { ...validArticle, summary: null };
    const result = ArticleSchema.parse(input);
    expect(result.summary).toBeNull();
  });

  it("rejects extra properties via strict()", () => {
    const input = { ...validArticle, extraField: "should not be here" };
    expect(() => ArticleSchema.parse(input)).toThrow();
  });

  it("rejects empty id", () => {
    expect(() => ArticleSchema.parse({ ...validArticle, id: "" })).toThrow();
  });

  it("rejects non-url strings for url", () => {
    expect(() => ArticleSchema.parse({ ...validArticle, url: "not-a-url" })).toThrow();
  });

  it("rejects empty topics array", () => {
    expect(() => ArticleSchema.parse({ ...validArticle, topics: [] })).toThrow();
  });

  it("rejects invalid topic in topics array", () => {
    expect(() => ArticleSchema.parse({ ...validArticle, topics: ["llm", "javascript"] })).toThrow();
  });
});

describe("FeedSchema", () => {
  const validFeed = {
    id: "feed-001",
    name: "Anthropic Blog",
    url: "https://anthropic.com/blog/feed.xml",
    category: "ai" as const,
    active: true,
    lastFetchedAt: null,
    etag: null,
  };

  it("parses a valid feed", () => {
    const result = FeedSchema.parse(validFeed);
    expect(result.id).toBe("feed-001");
    expect(result.name).toBe("Anthropic Blog");
    expect(result.category).toBe("ai");
    expect(result.active).toBe(true);
    expect(result.lastFetchedAt).toBeNull();
    expect(result.etag).toBeNull();
  });

  it("accepts a feed with lastFetchedAt and etag set", () => {
    const input = {
      ...validFeed,
      lastFetchedAt: new Date("2026-06-01T12:00:00Z"),
      etag: '"abc123"',
    };
    const result = FeedSchema.parse(input);
    expect(result.lastFetchedAt).toBeInstanceOf(Date);
    expect(result.etag).toBe('"abc123"');
  });

  it("rejects invalid category", () => {
    expect(() => FeedSchema.parse({ ...validFeed, category: "invalid" })).toThrow();
  });

  it("rejects extra properties via strict()", () => {
    expect(() => FeedSchema.parse({ ...validFeed, extra: true })).toThrow();
  });
});

describe("CreateArticleInputSchema", () => {
  it("parses a valid create input", () => {
    const input: CreateArticleInput = {
      title: "New Article",
      url: "https://example.com/new",
      source: "Test Feed",
      topics: ["ml"],
      publishedAt: new Date(),
      summary: null,
      rawContent: "body",
    };
    const result = CreateArticleInputSchema.parse(input);
    expect(result.title).toBe("New Article");
    // Should not contain id, fetchedAt, aiEnriched
    expect("id" in result).toBe(false);
    expect("fetchedAt" in result).toBe(false);
    expect("aiEnriched" in result).toBe(false);
  });
});

describe("CreateFeedInputSchema", () => {
  it("parses a valid create feed input", () => {
    const input: CreateFeedInput = {
      name: "New Feed",
      url: "https://example.com/feed.xml",
      category: "programming",
      active: true,
      etag: null,
    };
    const result = CreateFeedInputSchema.parse(input);
    expect(result.name).toBe("New Feed");
    // Should not contain id or lastFetchedAt
    expect("id" in result).toBe(false);
    expect("lastFetchedAt" in result).toBe(false);
  });
});

describe("Type exports", () => {
  it("Article is a valid type", () => {
    const article: Article = {
      id: "test",
      title: "Test",
      url: "https://example.com",
      source: "test",
      topics: ["general"],
      publishedAt: new Date(),
      fetchedAt: new Date(),
      summary: null,
      rawContent: "",
      aiEnriched: false,
    };
    expect(article.id).toBe("test");
  });

  it("Feed is a valid type", () => {
    const feed: Feed = {
      id: "f1",
      name: "Test Feed",
      url: "https://example.com/feed",
      category: "ai",
      active: true,
      lastFetchedAt: null,
      etag: null,
    };
    expect(feed.name).toBe("Test Feed");
  });
});
