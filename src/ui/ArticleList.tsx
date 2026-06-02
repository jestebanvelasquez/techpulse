import type { ArticleSummary } from "@/application/contracts/search-schemas";
import { ArticleCard } from "@/ui/ArticleCard";

export interface ArticleListProps {
  articles: ArticleSummary[];
  total: number;
  isLoading?: boolean;
  error?: string | null;
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-3 flex items-center gap-2">
        <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-5 w-20 rounded-full bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="mb-2 h-5 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mb-1 h-5 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mb-3 flex gap-1.5">
        <div className="h-4 w-12 rounded-full bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="space-y-1.5">
        <div className="h-3 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-3 w-5/6 rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="mt-2 h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export function ArticleList({ articles, total, isLoading, error }: ArticleListProps) {
  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/20">
        <div className="mb-2 text-red-600 dark:text-red-400">
          <svg
            className="mx-auto h-8 w-8"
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
        <p className="text-sm font-medium text-red-800 dark:text-red-300">{error}</p>
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
          Please try adjusting your search or refresh the page.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4" aria-label="Loading articles">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 py-16 dark:border-zinc-700">
        <svg
          className="mb-3 h-10 w-10 text-zinc-300 dark:text-zinc-600"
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
        <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">No articles found</p>
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          Try a different search term or topic.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {total > articles.length && (
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          Showing {articles.length} of {total} articles
        </p>
      )}
      <div className="space-y-4">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    </div>
  );
}
