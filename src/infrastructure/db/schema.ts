import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ─── Articles ─────────────────────────────────────────────────────────────────

export const articles = sqliteTable("articles", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  source: text("source").notNull(),
  publishedAt: text("published_at").notNull(),
  fetchedAt: text("fetched_at").notNull(),
  summary: text("summary"),
  rawContent: text("raw_content").notNull(),
  aiEnriched: integer("ai_enriched", { mode: "boolean" }).notNull().default(false),
  qualityScore: integer("quality_score").notNull().default(50),
});

export const articlesRelations = relations(articles, ({ many }) => ({
  topics: many(articleTopics),
}));

// ─── Feeds ────────────────────────────────────────────────────────────────────

export const feeds = sqliteTable("feeds", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull().unique(),
  category: text("category", {
    enum: ["ai", "programming", "architecture", "deployment"],
  }).notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  lastFetchedAt: text("last_fetched_at"),
  etag: text("etag"),
});

export const feedsRelations = relations(feeds, () => ({}));

// ─── Article Topics ───────────────────────────────────────────────────────────

export const articleTopics = sqliteTable(
  "article_topics",
  {
    articleId: text("article_id")
      .notNull()
      .references(() => articles.id),
    topic: text("topic").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.articleId, table.topic] }),
  }),
);

export const articleTopicsRelations = relations(articleTopics, ({ one }) => ({
  article: one(articles, {
    fields: [articleTopics.articleId],
    references: [articles.id],
  }),
}));
