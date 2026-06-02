import { describe, it, expect, vi, beforeEach } from "vitest";

// Hoisted mock create fn shared across test file
const { mockCreate } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
}));

// Mock the Anthropic SDK
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: {
        create: mockCreate,
      },
    })),
  };
});

// Mock the config/env
vi.mock("@/config/env", () => ({
  env: {
    ANTHROPIC_API_KEY: "sk-test-key",
    AI_MODEL: "claude-sonnet-4-20250514",
  },
}));

// Mock the logger to avoid side effects
vi.mock("@/observability/logger", () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import { enrichWithAI } from "@/infrastructure/ai/anthropic-client";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeResponse(text: string): any {
  return {
    content: [{ type: "text" as const, text }],
    id: "msg_123",
    model: "claude-sonnet-4-20250514",
    role: "assistant" as const,
    stop_reason: "end_turn" as const,
    stop_sequence: null,
    type: "message" as const,
    usage: { input_tokens: 150, output_tokens: 60 },
  };
}

describe("enrichWithAI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("valid response", () => {
    it("returns summary and topics when API returns valid JSON", async () => {
      mockCreate.mockResolvedValueOnce(
        makeResponse(
          JSON.stringify({
            summary: "This is a concise summary of the article content.",
            topics: ["llm", "agentic"],
          }),
        ),
      );

      const result = await enrichWithAI("Test Article", "Some content here");

      expect(result).not.toBeNull();
      expect(result!.summary).toBe("This is a concise summary of the article content.");
      expect(result!.topics).toEqual(["llm", "agentic"]);
    });

    it("handles JSON wrapped in markdown code fences", async () => {
      mockCreate.mockResolvedValueOnce(
        makeResponse(
          'Here is the result:\n```json\n{"summary": "A summary.", "topics": ["ml"]}\n```',
        ),
      );

      const result = await enrichWithAI("Test", "Content");

      expect(result).not.toBeNull();
      expect(result!.summary).toBe("A summary.");
      expect(result!.topics).toEqual(["ml"]);
    });

    it("filters out non-string elements from topics array", async () => {
      mockCreate.mockResolvedValueOnce(
        makeResponse(
          JSON.stringify({
            summary: "A summary.",
            topics: ["llm", 123, "ml", null],
          }),
        ),
      );

      const result = await enrichWithAI("Test", "Content");

      expect(result).not.toBeNull();
      expect(result!.topics).toEqual(["llm", "ml"]);
    });
  });

  describe("invalid JSON response", () => {
    it("returns null when response is not valid JSON", async () => {
      mockCreate.mockResolvedValueOnce(makeResponse("This is not JSON at all."));

      const result = await enrichWithAI("Test", "Content");
      expect(result).toBeNull();
    });

    it("returns null when JSON is missing required fields", async () => {
      mockCreate.mockResolvedValueOnce(makeResponse(JSON.stringify({ irrelevant: "data" })));

      const result = await enrichWithAI("Test", "Content");
      expect(result).toBeNull();
    });

    it("returns null when summary is not a string", async () => {
      mockCreate.mockResolvedValueOnce(
        makeResponse(JSON.stringify({ summary: 123, topics: ["llm"] })),
      );

      const result = await enrichWithAI("Test", "Content");
      expect(result).toBeNull();
    });
  });

  describe("API error handling", () => {
    it("returns null on auth error (no retry)", async () => {
      const authError = new Error("401 Authentication failed");
      mockCreate.mockRejectedValueOnce(authError);

      const result = await enrichWithAI("Test", "Content");
      expect(result).toBeNull();
      // Should only be called once (no retry on auth errors)
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });

    it("returns null on 400 error (no retry)", async () => {
      const badRequestError = new Error("400 Bad Request");
      mockCreate.mockRejectedValueOnce(badRequestError);

      const result = await enrichWithAI("Test", "Content");
      expect(result).toBeNull();
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });

    it("retries on rate limit errors, then returns null", async () => {
      const rateLimitError = new Error("429 Too Many Requests");
      mockCreate.mockRejectedValue(rateLimitError);

      const result = await enrichWithAI("Test", "Content");
      expect(result).toBeNull();
      expect(mockCreate).toHaveBeenCalledTimes(3);
    }, 30_000);

    it("returns null when response has no text block", async () => {
      mockCreate.mockResolvedValueOnce({
        content: [{ type: "tool_use", id: "tool_1", name: "test" }],
        id: "msg_129",
        model: "claude-sonnet-4-20250514",
        role: "assistant",
        stop_reason: "end_turn",
        stop_sequence: null,
        stop_details: null,
        container: null,
        type: "message",
        usage: { input_tokens: 100, output_tokens: 20 },
      } as const);

      const result = await enrichWithAI("Test", "Content");
      expect(result).toBeNull();
    });

    it("succeeds on retry after initial network failure", async () => {
      const networkError = new Error("Network error");
      mockCreate
        .mockRejectedValueOnce(networkError) // First call fails
        .mockResolvedValueOnce(
          makeResponse(
            JSON.stringify({
              summary: "Success on retry.",
              topics: ["devops"],
            }),
          ),
        );

      const result = await enrichWithAI("Test", "Content");
      expect(result).not.toBeNull();
      expect(result!.summary).toBe("Success on retry.");
      expect(mockCreate).toHaveBeenCalledTimes(2);
    }, 30_000);
  });
});
