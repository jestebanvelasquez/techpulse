import type { SearchResponse } from "@/application/contracts/search-schemas";
import { emptySearchResponse } from "@/application/contracts/search-schemas";
import type { Topic } from "@/domain/entities";
import { TOPICS } from "@/domain";
import { ArticleList } from "@/ui/ArticleList";
import { Pagination } from "@/ui/Pagination";
import { PageClientWrapper } from "@/ui/PageClientWrapper";
import { SiteHeader } from "@/ui/SiteHeader";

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

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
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

  // Show featured only on page 1 without topic filter and without query
  const showFeatured = page === 1 && !activeTopic && !query;

  return (
    <>
      <SiteHeader activeTopic={activeTopic} />

      <main className="mx-auto w-full max-w-[860px] flex-1 px-6 py-8 sm:px-6 sm:py-8">
        {/* Favorite topics (client-side) */}
        <PageClientWrapper activeTopic={activeTopic} />

        {/* Meta row: count + updated */}
        <div className="mb-6 flex items-center justify-between">
          {result.total > 0 && (
            <span className="text-[13px] text-stone-400 dark:text-stone-500">
              Mostrando {result.articles.length} de {result.total} artículos
            </span>
          )}
          <div className="flex items-center gap-1.5">
            {result.lastUpdatedAt && (
              <>
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: "#22c55e",
                    boxShadow: "0 0 0 3px rgba(34,197,94,0.18)",
                  }}
                />
                <span className="text-[12px] text-stone-400 dark:text-stone-500">
                  Actualizado hace {timeAgo(result.lastUpdatedAt)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Articles */}
        <section className="mb-8">
          <ArticleList
            articles={result.articles}
            total={result.total}
            error={fetchError}
            showFeatured={showFeatured}
            lastUpdatedAt={result.lastUpdatedAt}
          />
        </section>

        {/* Pagination */}
        {result.totalPages > 1 && (
          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            baseUrl={`/${query ? `?query=${encodeURIComponent(query)}` : ""}`}
          />
        )}
      </main>
    </>
  );
}
