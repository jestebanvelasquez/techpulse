import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { SearchResponse } from "@/application/contracts/search-schemas";
import { emptySearchResponse } from "@/application/contracts/search-schemas";
import { TOPICS } from "@/domain";
import type { Topic } from "@/domain/entities";
import { ArticleList } from "@/ui/ArticleList";
import { Pagination } from "@/ui/Pagination";
import { SiteHeader } from "@/ui/SiteHeader";
import { LABEL_MAP, TOPIC_DOT_COLORS } from "@/ui/topic-colors";

// ISR: revalidate every 15 minutes
export const revalidate = 900;

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

interface TopicPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ query?: string; page?: string }>;
}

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

  const topicDotColor = TOPIC_DOT_COLORS[topic];

  return (
    <>
      <SiteHeader activeTopic={topic} showSearch={false} />

      <main className="mx-auto w-full max-w-[860px] flex-1 px-6 py-8 sm:px-6 sm:py-8">
        {/* Topic header */}
        <header className="mb-8">
          <Link
            href="/"
            className="mb-3 inline-flex items-center gap-1 text-sm text-stone-500 transition-colors hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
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
          <div className="flex items-center gap-3">
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: topicDotColor }}
              aria-hidden="true"
            />
            <h1
              className="text-3xl font-semibold leading-tight tracking-tight"
              style={{ fontFamily: "var(--font-newsreader), serif" }}
            >
              {LABEL_MAP[topic]}
            </h1>
          </div>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Articles about {LABEL_MAP[topic].toLowerCase()}
          </p>
        </header>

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
            showFeatured={false}
            lastUpdatedAt={result.lastUpdatedAt}
          />
        </section>

        {/* Pagination */}
        {result.totalPages > 1 && (
          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            baseUrl={`/topic/${topic}${query ? `?query=${encodeURIComponent(query)}` : ""}`}
          />
        )}
      </main>
    </>
  );
}
