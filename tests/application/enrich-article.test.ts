import { describe, it, expect, vi, beforeEach } from "vitest";

// Use vi.hoisted so the variable is available during mock factory hoisting
const mockFlags = vi.hoisted(() => ({ aiEnrichEnabled: false }));

// Mock the Anthropic module BEFORE any imports
vi.mock("@/infrastructure/ai/anthropic-client", () => ({
  enrichWithAI: vi.fn(),
}));

// Mock the DB module
vi.mock("@/infrastructure/db", () => ({
  getDb: vi.fn(),
}));

vi.mock("@/config/flags", () => ({
  flags: mockFlags,
}));

vi.mock("@/config/env", () => ({
  env: {
    AI_DAILY_ENRICH_LIMIT: 200,
  },
}));

vi.mock("@/observability/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import { enrichArticle } from "@/application/enrich-article";
import { enrichWithAI } from "@/infrastructure/ai/anthropic-client";
import { getDb } from "@/infrastructure/db";

const mockEnrichWithAI = vi.mocked(enrichWithAI);
const mockGetDb = vi.mocked(getDb);

const ARTICLE_ID = "article-1";

function makeMockDb(overrides: {
  article?: Partial<{
    id: string;
    title: string;
    rawContent: string;
    aiEnriched: boolean;
    summary: string | null;
  }>;
  dailyCount?: number;
}) {
  const article = {
    id: ARTICLE_ID,
    title: "Test AI Article",
    rawContent: "This is the full content of the test article...",
    aiEnriched: false,
    summary: null as string | null,
    ...overrides.article,
  };

  return {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    get: vi.fn().mockReturnValue(article),
    all: vi.fn().mockReturnValue([{ count: overrides.dailyCount ?? 0 }]),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    run: vi.fn(),
  };
}

describe("enrichArticle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("flag OFF", () => {
    beforeEach(() => {
      mockFlags.aiEnrichEnabled = false;
    });

    it("returns null and does not call Anthropic when flag is OFF", async () => {
      const mockDb = makeMockDb({});
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);

      const result = await enrichArticle(ARTICLE_ID);
      expect(result).toBeNull();
      expect(mockEnrichWithAI).not.toHaveBeenCalled();
    });

    it("does not call Anthropic even when article is not yet enriched", async () => {
      const mockDb = makeMockDb({
        article: { aiEnriched: false },
      });
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);

      const result = await enrichArticle(ARTICLE_ID);
      expect(result).toBeNull();
      expect(mockEnrichWithAI).not.toHaveBeenCalled();
    });
  });

  describe("flag ON", () => {
    beforeEach(() => {
      mockFlags.aiEnrichEnabled = true;
    });

    it("returns null when article already has aiEnriched set to true (idempotent)", async () => {
      const mockDb = makeMockDb({
        article: { aiEnriched: true },
      });
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);

      const result = await enrichArticle(ARTICLE_ID);
      expect(result).toBeNull();
      expect(mockEnrichWithAI).not.toHaveBeenCalled();
    });

    it("returns summary and topics when API returns valid result", async () => {
      const mockDb = makeMockDb({});
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);
      mockEnrichWithAI.mockResolvedValueOnce({
        summary: "AI-generated summary of the article.",
        topics: ["llm", "agentic"],
      });

      const result = await enrichArticle(ARTICLE_ID);

      expect(result).not.toBeNull();
      expect(result!.summary).toBe("AI-generated summary of the article.");
      expect(result!.topics).toEqual(["llm", "agentic"]);
      expect(mockEnrichWithAI).toHaveBeenCalledWith(
        "Test AI Article",
        "This is the full content of the test article...",
      );
      expect(mockEnrichWithAI).toHaveBeenCalledTimes(1);
    });

    it("returns null when API returns null (fallback)", async () => {
      const mockDb = makeMockDb({});
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);
      mockEnrichWithAI.mockResolvedValueOnce(null);

      const result = await enrichArticle(ARTICLE_ID);
      expect(result).toBeNull();
      expect(mockEnrichWithAI).toHaveBeenCalledTimes(1);
    });

    it("returns null when daily limit is reached", async () => {
      const mockDb = makeMockDb({ dailyCount: 200 });
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);

      const result = await enrichArticle(ARTICLE_ID);
      expect(result).toBeNull();
      expect(mockEnrichWithAI).not.toHaveBeenCalled();
    });

    it("filters invalid topics and falls back to general", async () => {
      const mockDb = makeMockDb({});
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);
      mockEnrichWithAI.mockResolvedValueOnce({
        summary: "A summary.",
        topics: ["python", "invalid-topic"],
      });

      const result = await enrichArticle(ARTICLE_ID);

      expect(result).not.toBeNull();
      expect(result!.topics).toEqual(["python"]);
    });

    it("returns null when daily limit is exactly at threshold", async () => {
      const mockDb = makeMockDb({ dailyCount: 200 });
      mockGetDb.mockReturnValue(mockDb as unknown as ReturnType<typeof getDb>);

      const result = await enrichArticle(ARTICLE_ID);
      expect(result).toBeNull();
      expect(mockEnrichWithAI).not.toHaveBeenCalled();
    });
  });
});
