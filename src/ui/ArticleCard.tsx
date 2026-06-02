import type { ArticleSummary } from "@/application/contracts/search-schemas";
import { Favicon } from "@/ui/Favicon";
import { SourceBadge } from "@/ui/SourceBadge";
import { TopicChips } from "@/ui/TopicChips";
import { LABEL_MAP, TOPIC_CLASSES, TOPIC_DOT_COLORS } from "@/ui/topic-colors";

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

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, "");
}

function stripCodeBlocks(text: string): string {
  return text.replace(/```[\s\S]*?```/g, "[code]");
}

function excerpt(text: string | null, maxLength = 160): string | null {
  if (!text) return null;

  let clean = stripHtml(text);
  clean = stripCodeBlocks(clean);

  clean = clean.replace(/\s+/g, " ").trim();

  if (clean.length === 0) return null;

  if (clean.length <= maxLength) return clean;

  const truncated = clean.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");
  if (lastSpace > 0) {
    return truncated.slice(0, lastSpace) + "…";
  }
  return truncated + "…";
}

export interface ArticleCardProps {
  article: ArticleSummary;
  featured?: boolean;
  index?: number;
}

export function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const excerptText = excerpt(article.summary);
  const firstTopic = article.topics[0];

  if (featured) {
    return (
      <article
        className="group relative cursor-pointer rounded-2xl border border-stone-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-sm dark:border-stone-700 dark:bg-stone-900 dark:hover:border-stone-600 dark:hover:shadow-stone-900/50 sm:p-7"
        style={
          firstTopic
            ? {
                background: `radial-gradient(120% 80% at 100% 0%, ${TOPIC_DOT_COLORS[firstTopic]}11, transparent 60%), #ffffff`,
              }
            : undefined
        }
      >
        {/* Kicker — always agentic color */}
        {firstTopic && (
          <p className="mb-[10px] text-[11px] font-bold uppercase tracking-[0.08em] text-pink-500 dark:text-pink-400"
            style={{ fontFamily: "var(--font-plex-mono), monospace" }}
          >
            Más reciente · {LABEL_MAP[firstTopic]}
          </p>
        )}

        {/* Title — Newsreader */}
        <h2
          className="mb-[10px] font-serif text-2xl font-semibold leading-[1.18] tracking-tight text-stone-900 dark:text-stone-100 sm:text-3xl"
          style={{ fontFamily: "var(--font-newsreader), serif" }}
        >
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="after:absolute after:inset-0 transition-colors"
          >
            {article.title}
          </a>
        </h2>

        {/* Excerpt */}
        {excerptText && (
          <p className="mb-4 text-[15px] leading-[1.6] text-stone-600 line-clamp-2 dark:text-stone-400">
            {excerptText}
          </p>
        )}

        {/* Footer row */}
        <div className="relative mt-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-[9px]">
            <Favicon source={article.source} />
            <SourceBadge source={article.source} />
          </div>
          <time
            dateTime={article.publishedAt}
            className="text-[12px] text-stone-400 dark:text-stone-500"
            style={{ fontFamily: "var(--font-plex-mono), monospace" }}
          >
            · {timeAgo(article.publishedAt)}
          </time>
        </div>

        {/* Topic chips */}
        <div className="relative mt-3">
          <TopicChips topics={article.topics} size="sm" />
        </div>

        {article.aiEnriched && (
          <span
            className="absolute right-[26px] top-[26px] inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400"
            style={{ fontFamily: "var(--font-plex-mono), monospace" }}
          >
            AI
          </span>
        )}
      </article>
    );
  }

  return (
    <article className="group relative cursor-pointer rounded-2xl border border-transparent p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-200 hover:bg-white hover:shadow-sm dark:hover:border-stone-700 dark:hover:bg-stone-900 sm:p-5">
      {/* Source row: favicon + name · time */}
      <div className="relative mb-[9px] flex items-center gap-[9px]">
        <Favicon source={article.source} />
        <span
          className="text-[12.5px] font-medium text-stone-500 dark:text-stone-400"
          style={{ fontFamily: "var(--font-plex-mono), monospace" }}
        >
          {article.source}
        </span>
        <time
          dateTime={article.publishedAt}
          className="text-[12px] text-stone-400 dark:text-stone-500"
          style={{ fontFamily: "var(--font-plex-mono), monospace" }}
        >
          · {timeAgo(article.publishedAt)}
        </time>
      </div>

      {/* Title — Newsreader */}
      <h3
        className="mb-[7px] font-serif text-lg font-semibold leading-snug tracking-tight text-stone-900 transition-colors duration-200 group-hover:text-pink-600 dark:text-stone-100 dark:group-hover:text-pink-400 sm:text-xl"
        style={{ fontFamily: "var(--font-newsreader), serif" }}
      >
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="after:absolute after:inset-0"
        >
          {article.title}
        </a>
      </h3>

      {/* Excerpt */}
      {excerptText && (
        <p className="mb-2 text-[14px] leading-[1.55] text-stone-600 line-clamp-2 dark:text-stone-400">
          {excerptText}
        </p>
      )}

      {/* Tags row — uses TOPIC_CLASSES for static Tailwind classes */}
      <div className="relative mt-3 flex flex-wrap items-center gap-[6px]">
        {article.topics.map((topic) => {
          const cls = TOPIC_CLASSES[topic];
          return (
            <span
              key={topic}
              className={`inline-flex items-center rounded-[6px] px-[9px] py-[3px] text-[11px] font-medium ${cls}`}
              style={{ fontFamily: "'IBM Plex Mono', var(--font-plex-mono), monospace" }}
            >
              {LABEL_MAP[topic]}
            </span>
          );
        })}
        {article.aiEnriched && (
          <span
            className="inline-flex items-center rounded-[6px] bg-stone-100 px-[9px] py-[3px] text-[11px] font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400"
            style={{ fontFamily: "'IBM Plex Mono', var(--font-plex-mono), monospace" }}
          >
            AI
          </span>
        )}
      </div>
    </article>
  );
}
