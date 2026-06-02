export type Topic =
  | "llm"
  | "python"
  | "agentic"
  | "deployment"
  | "architecture"
  | "ml"
  | "devops"
  | "general";

export const TOPICS: Topic[] = [
  "llm",
  "python",
  "agentic",
  "deployment",
  "architecture",
  "ml",
  "devops",
  "general",
];

export interface Article {
  id: string;
  title: string;
  url: string;
  source: string;
  topics: Topic[];
  publishedAt: Date;
  fetchedAt: Date;
  summary: string | null;
  rawContent: string;
  aiEnriched: boolean;
}

export interface Feed {
  id: string;
  name: string;
  url: string;
  category: "ai" | "programming" | "architecture" | "deployment";
  active: boolean;
  lastFetchedAt: Date | null;
  etag: string | null;
}

export interface CreateArticleInput {
  title: string;
  url: string;
  source: string;
  topics: Topic[];
  publishedAt: Date;
  summary: string | null;
  rawContent: string;
}

export interface CreateFeedInput {
  name: string;
  url: string;
  category: "ai" | "programming" | "architecture" | "deployment";
  active: boolean;
  etag: string | null;
}
