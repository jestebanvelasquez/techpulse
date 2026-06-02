/**
 * Shared Zod schemas for the Search API contract.
 *
 * Both backend (search use case + route handler) and frontend (components)
 * import from this file. Do NOT change this contract without updating both.
 */
import { z } from "zod";
import { TopicSchema } from "@/domain/schemas";

// ─── Request ──────────────────────────────────────────────────────────────────

export const SearchParamsSchema = z.object({
  query: z.string().max(200).optional(),
  topic: TopicSchema.optional(),
  category: z.enum(["ai", "programming", "architecture", "deployment"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type SearchParams = z.infer<typeof SearchParamsSchema>;

// ─── Response ─────────────────────────────────────────────────────────────────

export const ArticleSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  source: z.string(),
  topics: z.array(TopicSchema),
  publishedAt: z.string(), // ISO 8601
  summary: z.string().nullable(),
  aiEnriched: z.boolean(),
});

export type ArticleSummary = z.infer<typeof ArticleSummarySchema>;

export const SearchResponseSchema = z.object({
  articles: z.array(ArticleSummarySchema),
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  totalPages: z.number().int().min(0),
  lastUpdatedAt: z.string(), // ISO 8601
});

export type SearchResponse = z.infer<typeof SearchResponseSchema>;

// ─── Default response for empty/error states ────────────────────────────────

export function emptySearchResponse(params: SearchParams): SearchResponse {
  return {
    articles: [],
    total: 0,
    page: params.page,
    pageSize: params.pageSize,
    totalPages: 0,
    lastUpdatedAt: new Date().toISOString(),
  };
}
