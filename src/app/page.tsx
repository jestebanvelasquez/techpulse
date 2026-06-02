import type { SearchResponse } from "@/application/contracts/search-schemas";
import { emptySearchResponse } from "@/application/contracts/search-schemas";
import type { Topic } from "@/domain/entities";
import { TOPICS } from "@/domain";
import { ArticleList } from "@/ui/ArticleList";
import { Pagination } from "@/ui/Pagination";
import { SearchBar } from "@/ui/SearchBar";
import { PageClientWrapper } from "@/ui/PageClientWrapper";
import { TopicFilterSection } from "@/ui/TopicFilterSection";

// ISR: revalidate every 15 minutes
export const revalidate = 900;

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

interface HomeProps {
  searchParams: Promise<{ query?: string; topic?: string; page?: string }>;
}

async function fetchArticles(params: {
  query?: string;
  topic?: string;
  page: number;
}): Promise<SearchResponse> {
  try {
    const url = new URL("/api/search", API_BASE);
    if (params.query) url.searchParams.set("query", params.query);
    if (params.topic) url.searchParams.set("topic", params.topic);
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

function formatLastUpdated(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function Home(props: HomeProps) {
  const sp = await props.searchParams;
  const query = sp.query ?? "";
  const topicParam = sp.topic;
  const page = sp.page ? Math.max(1, parseInt(sp.page, 10) || 1) : 1;

  // Validate topic
  const activeTopic: Topic | undefined = TOPICS.includes(topicParam as Topic)
    ? (topicParam as Topic)
    : undefined;

  let result: SearchResponse;
  let fetchError: string | null = null;

  try {
    result = await fetchArticles({ query, topic: activeTopic, page });
  } catch (err) {
    result = emptySearchResponse({ query, topic: activeTopic, page, pageSize: 20 });
    fetchError = err instanceof Error ? err.message : "An unexpected error occurred";
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <header className="mb-8">
        <h1 className="mb-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          TechPulse
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          AI, programming, architecture &amp; deployment news
        </p>
      </header>

      {/* Search */}
      <section className="mb-6">
        <SearchBar initialQuery={query} placeholder="Search articles…" />
      </section>

      {/* Favorite topics (client-side) */}
      <PageClientWrapper activeTopic={activeTopic} />

      {/* Topic filter (client-side navigation) */}
      <TopicFilterSection activeTopic={activeTopic} />

      {/* Last updated */}
      {!fetchError && result.articles.length > 0 && (
        <p className="mb-4 text-xs text-zinc-400 dark:text-zinc-500">
          Last updated: {formatLastUpdated(result.lastUpdatedAt)}
        </p>
      )}

      {/* Articles */}
      <section className="mb-8">
        <ArticleList articles={result.articles} total={result.total} error={fetchError} />
      </section>

      {/* Pagination */}
      {result.totalPages > 1 && (
        <Pagination
          currentPage={result.page}
          totalPages={result.totalPages}
          baseUrl={`/${query ? `?query=${encodeURIComponent(query)}` : ""}`}
        />
      )}
    </div>
  );
}
