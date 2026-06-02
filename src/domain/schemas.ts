import { z } from "zod";

export const TopicSchema = z.enum([
  "llm",
  "python",
  "agentic",
  "deployment",
  "architecture",
  "ml",
  "devops",
  "general",
]);

export const ArticleSchema = z
  .object({
    id: z.string().min(1, "Article id is required"),
    title: z.string().min(1, "Title is required"),
    url: z.string().url("URL must be valid"),
    source: z.string().min(1, "Source is required"),
    topics: z.array(TopicSchema).min(1, "At least one topic is required"),
    publishedAt: z.date(),
    fetchedAt: z.date(),
    summary: z.string().nullable(),
    rawContent: z.string(),
    aiEnriched: z.boolean(),
  })
  .strict();

export const FeedSchema = z
  .object({
    id: z.string().min(1, "Feed id is required"),
    name: z.string().min(1, "Feed name is required"),
    url: z.string().url("Feed URL must be valid"),
    category: z.enum(["ai", "programming", "architecture", "deployment"]),
    active: z.boolean(),
    lastFetchedAt: z.date().nullable(),
    etag: z.string().nullable(),
  })
  .strict();

export const CreateArticleInputSchema = z
  .object({
    title: z.string().min(1, "Title is required"),
    url: z.string().url("URL must be valid"),
    source: z.string().min(1, "Source is required"),
    topics: z.array(TopicSchema).min(1, "At least one topic is required"),
    publishedAt: z.date(),
    summary: z.string().nullable(),
    rawContent: z.string(),
  })
  .strict();

export const CreateFeedInputSchema = z
  .object({
    name: z.string().min(1, "Feed name is required"),
    url: z.string().url("Feed URL must be valid"),
    category: z.enum(["ai", "programming", "architecture", "deployment"]),
    active: z.boolean(),
    etag: z.string().nullable(),
  })
  .strict();
