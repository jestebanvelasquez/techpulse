import type { ArticleSummary } from "@/application/contracts/search-schemas";
import { ArticleCard } from "@/ui/ArticleCard";

export interface ArticleListProps {
  articles: ArticleSummary[];
  total: number;
  isLoading?: boolean;
  error?: string | null;
  showFeatured?: boolean;
  lastUpdatedAt?: string;
}

function SkeletonCard({ featured = false }: { featured?: boolean }) {
  if (featured) {
    return (
      <div className="animate-pulse rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-700 dark:bg-stone-900 sm:p-7">
        <div className="mb-[10px] h-3 w-24 rounded bg-stone-200 dark:bg-stone-700" />
        <div className="mb-1 h-7 w-4/5 rounded bg-stone-200 dark:bg-stone-700" />
        <div className="mb-1 h-7 w-3/5 rounded bg-stone-200 dark:bg-stone-700" />
        <div className="mb-4 space-y-1.5">
          <div className="h-3 w-full rounded bg-stone-200 dark:bg-stone-700" />
          <div className="h-3 w-4/5 rounded bg-stone-200 dark:bg-stone-700" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-[18px] w-[18px] rounded bg-stone-200 dark:bg-stone-700" />
          <div className="h-3 w-20 rounded bg-stone-200 dark:bg-stone-700" />
          <div className="ml-auto h-3 w-12 rounded bg-stone-200 dark:bg-stone-700" />
        </div>
      </div>
    );
  }

  return (
    <div className="animate-pulse rounded-2xl p-4 sm:p-5">
      <div className="mb-[9px] flex items-center gap-[9px]">
        <div className="h-[18px] w-[18px] rounded bg-stone-200 dark:bg-stone-700" />
        <div className="h-3 w-20 rounded bg-stone-200 dark:bg-stone-700" />
        <div className="h-3 w-12 rounded bg-stone-200 dark:bg-stone-700" />
      </div>
      <div className="mb-[7px] h-5 w-4/5 rounded bg-stone-200 dark:bg-stone-700" />
      <div className="mb-2 space-y-1">
        <div className="h-3 w-full rounded bg-stone-200 dark:bg-stone-700" />
        <div className="h-3 w-4/5 rounded bg-stone-200 dark:bg-stone-700" />
      </div>
      <div className="flex gap-1.5">
        <div className="h-[18px] w-12 rounded bg-stone-200 dark:bg-stone-700" />
        <div className="h-[18px] w-16 rounded bg-stone-200 dark:bg-stone-700" />
      </div>
    </div>
  );
}

export function ArticleList({
  articles,
  isLoading,
  error,
  showFeatured = true,
}: ArticleListProps) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="mb-4 text-stone-400 dark:text-stone-500">
          <svg
            className="h-10 w-10"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
            />
          </svg>
        </div>
        <p className="text-sm font-medium text-stone-900 dark:text-stone-100">{error}</p>
        <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">
          Please try adjusting your search or refresh the page.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-[2px]" aria-label="Loading articles">
        <SkeletonCard featured />
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <svg
          className="mb-4 h-10 w-10 text-stone-400 dark:text-stone-500"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Zm3.75 11.625a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
          />
        </svg>
        <p className="text-sm font-medium text-stone-600 dark:text-stone-400">No articles found</p>
        <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">
          Try a different search term or topic.
        </p>
      </div>
    );
  }

  const shouldShowFeatured = showFeatured && articles.length > 0;
  const listArticles = shouldShowFeatured ? articles.slice(1) : articles;
  const featuredArticle = shouldShowFeatured ? articles[0] : undefined;

  return (
    <>
      {/* Featured card */}
      {featuredArticle && (
        <div className="animate-fadeInUp" style={{ animationDelay: "0.02s" }}>
          <ArticleCard article={featuredArticle} featured index={0} />
        </div>
      )}

      {/* List cards — gap of 2px between cards */}
      <div
        className="flex flex-col space-y-1"
        style={featuredArticle ? { marginTop: 28 } : undefined}
      >
        {listArticles.map((article, idx) => (
          <div
            key={article.id}
            className="animate-fadeInUp"
            style={{ animationDelay: `${(idx + 1) * 0.04}s` }}
          >
            <ArticleCard article={article} index={idx + 1} />
          </div>
        ))}
      </div>
    </>
  );
}
