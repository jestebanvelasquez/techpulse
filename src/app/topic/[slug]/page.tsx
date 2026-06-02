import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { SearchResponse } from "@/application/contracts/search-schemas";
import { emptySearchResponse } from "@/application/contracts/search-schemas";
import { TOPICS } from "@/domain";
import type { Topic } from "@/domain/entities";
import { ArticleList } from "@/ui/ArticleList";
import { Pagination } from "@/ui/Pagination";
import { SearchBar } from "@/ui/SearchBar";

// ISR: revalidate every 15 minutes
export const revalidate = 900;

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

interface TopicPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ query?: string; page?: string }>;
}

const LABEL_MAP: Record<Topic, string> = {
  llm: "LLM",
  python: "Python",
  agentic: "Agentic",
  deployment: "Deployment",
  architecture: "Architecture",
  ml: "ML",
  devops: "DevOps",
  general: "General",
};

async function fetchArticles(params: {
  query?: string;
  topic: Topic;
  page: number;
}): Promise<SearchResponse> {
  try {
    const url = new URL("/api/search", API_BASE);
    if (params.query) url.searchParams.set("query", params.query);
    url.searchParams.set("topic", params.topic);
    url.searchParams.set("page", String(params.page));

    const res = await fetch(url.toString(), { next: { revalidate: 900 } });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`API error ${res.status}: ${body}`);
    }

    const data: SearchResponse = await res.json();
    return data;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("API error")) {
      throw err;
    }
    throw new Error("Failed to fetch articles. Please try again.");
  }
}

export async function generateMetadata(props: TopicPageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const topic = TOPICS.find((t) => t === slug);
  if (!topic) return { title: "Topic Not Found — TechPulse" };
  return {
    title: `${LABEL_MAP[topic]} News`,
    description: `Latest ${LABEL_MAP[topic].toLowerCase()} news, articles, and updates curated from top tech sources.`,
  };
}

export default async function TopicPage(props: TopicPageProps) {
  const { slug } = await props.params;
  const sp = await props.searchParams;

  // Validate topic slug
  if (!TOPICS.includes(slug as Topic)) {
    notFound();
  }

  const topic = slug as Topic;
  const query = sp.query ?? "";
  const page = sp.page ? Math.max(1, parseInt(sp.page, 10) || 1) : 1;

  let result: SearchResponse;
  let fetchError: string | null = null;

  try {
    result = await fetchArticles({ query, topic, page });
  } catch (err) {
    result = emptySearchResponse({ query, topic, page, pageSize: 20 });
    fetchError = err instanceof Error ? err.message : "An unexpected error occurred";
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <header className="mb-8">
        <Link
          href="/"
          className="mb-2 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Back to all articles
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {LABEL_MAP[topic]}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Articles about {LABEL_MAP[topic].toLowerCase()}
        </p>
      </header>

      {/* Search */}
      <section className="mb-6">
        <SearchBar initialQuery={query} placeholder={`Search in ${LABEL_MAP[topic]}…`} />
      </section>

      {/* Articles */}
      <section className="mb-8">
        <ArticleList articles={result.articles} total={result.total} error={fetchError} />
      </section>

      {/* Pagination */}
      {result.totalPages > 1 && (
        <Pagination
          currentPage={result.page}
          totalPages={result.totalPages}
          baseUrl={`/topic/${topic}${query ? `?query=${encodeURIComponent(query)}` : ""}`}
        />
      )}
    </div>
  );
}
