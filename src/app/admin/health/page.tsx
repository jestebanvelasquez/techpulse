import { getDb } from "@/infrastructure/db";
import { feeds, articles, articleTopics } from "@/infrastructure/db/schema";
import { count, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Health — TechPulse",
};

export const dynamic = "force-dynamic";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FeedRow {
  id: string;
  name: string;
  url: string;
  category: "ai" | "programming" | "architecture" | "deployment";
  active: boolean;
  lastFetchedAt: string | null;
  etag: string | null;
}

interface TopicCount {
  topic: string;
  count: number;
}

interface CategoryCount {
  category: string;
  count: number;
}

interface ArticleStats {
  total: number;
  aiEnriched: number;
  categories: CategoryCount[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Queries ──────────────────────────────────────────────────────────────────

function loadAllFeeds(): FeedRow[] {
  return getDb().select().from(feeds).orderBy(feeds.name).all() as unknown as FeedRow[];
}

function loadArticleStats(): ArticleStats {
  const db = getDb();

  const totalRow = db.select({ value: count() }).from(articles).all() as unknown as Array<{
    value: number;
  }>;
  const total = totalRow[0]?.value ?? 0;

  const enrichedRow = db
    .select({ value: count() })
    .from(articles)
    .where(eq(articles.aiEnriched, true))
    .all() as unknown as Array<{ value: number }>;
  const aiEnriched = enrichedRow[0]?.value ?? 0;

  // Articles by feed category — approximate via LIKE match on source column
  const categories = db.all<CategoryCount>(
    sql`
    SELECT f.category, COUNT(a.id) as count
    FROM articles a
    JOIN feeds f ON a.source LIKE '%' || f.name || '%'
    GROUP BY f.category
    ORDER BY f.category
    `,
  );

  return { total, aiEnriched, categories };
}

function loadTopicDistribution(): TopicCount[] {
  const rows = getDb()
    .select({
      topic: articleTopics.topic,
      value: count(),
    })
    .from(articleTopics)
    .groupBy(articleTopics.topic)
    .orderBy(articleTopics.topic)
    .all() as unknown as Array<{ topic: string; value: number }>;

  return rows.map((r) => ({ topic: r.topic, count: r.value }));
}

function loadLastIngestTime(): string | null {
  const rows = getDb()
    .select({ lastFetchedAt: feeds.lastFetchedAt })
    .from(feeds)
    .where(sql`${feeds.lastFetchedAt} IS NOT NULL`)
    .orderBy(sql`${feeds.lastFetchedAt} DESC`)
    .limit(1)
    .all() as unknown as Array<{ lastFetchedAt: string }>;

  return rows.length > 0 ? (rows[0]?.lastFetchedAt ?? null) : null;
}

// ─── Bar Component ────────────────────────────────────────────────────────────

function Bar({ label, count, max }: { label: string; count: number; max: number }) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-right text-sm text-zinc-600 dark:text-zinc-400">
        {label}
      </span>
      <div className="flex-1">
        <div className="h-5 w-full overflow-hidden rounded bg-zinc-200 dark:bg-zinc-700">
          <div
            className="h-full rounded bg-emerald-500 transition-all"
            style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>
      <span className="w-12 text-right text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
        {count}
      </span>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color: "blue" | "purple" | "emerald" | "amber";
}) {
  const borderColor: Record<string, string> = {
    blue: "border-blue-500",
    purple: "border-purple-500",
    emerald: "border-emerald-500",
    amber: "border-amber-500",
  };

  return (
    <div
      className={`rounded-lg border-l-4 ${borderColor[color]} border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900`}
    >
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{sub}</p>}
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 text-sm ${className ?? ""}`}>{children}</td>;
}

function CategoryCard({ category, count }: { category: string; count: number }) {
  const colorMap: Record<string, string> = {
    ai: "text-sky-600 dark:text-sky-400",
    programming: "text-emerald-600 dark:text-emerald-400",
    architecture: "text-violet-600 dark:text-violet-400",
    deployment: "text-amber-600 dark:text-amber-400",
  };

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
      <p
        className={`text-sm font-medium capitalize ${colorMap[category] ?? "text-zinc-600 dark:text-zinc-400"}`}
      >
        {category}
      </p>
      <p className="mt-1 text-xl font-bold text-zinc-900 dark:text-zinc-50">
        {count.toLocaleString()}
      </p>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HealthPage() {
  const allFeeds = loadAllFeeds();
  const stats = loadArticleStats();
  const topicCounts = loadTopicDistribution();
  const lastIngest = loadLastIngestTime();

  const activeFeeds = allFeeds.filter((f) => f.active);
  const inactiveFeeds = allFeeds.filter((f) => !f.active);
  const maxTopicCount = topicCounts.reduce((m, t) => Math.max(m, t.count), 0);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Health Dashboard
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Feed status, article stats, and system overview
        </p>
      </header>

      {/* Server-rendered, updates on each request (force-dynamic) */}
      <p className="mb-6 text-xs text-zinc-400 dark:text-zinc-500">
        Auto-refreshes on each request
      </p>

      {/* Stats Cards */}
      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Articles" value={stats.total.toLocaleString()} color="blue" />
        <StatCard
          label="AI Enriched"
          value={stats.aiEnriched.toLocaleString()}
          sub={stats.total > 0 ? `${((stats.aiEnriched / stats.total) * 100).toFixed(1)}%` : "0%"}
          color="purple"
        />
        <StatCard
          label="Active Feeds"
          value={activeFeeds.length.toString()}
          sub={`${inactiveFeeds.length} inactive`}
          color="emerald"
        />
        <StatCard
          label="Topics Assigned"
          value={topicCounts.reduce((s, t) => s + t.count, 0).toLocaleString()}
          color="amber"
        />
      </section>

      {/* Article Categories */}
      {stats.categories.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold text-zinc-800 dark:text-zinc-200">
            Articles by Feed Category
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.categories.map((cat) => (
              <CategoryCard key={cat.category} category={cat.category} count={cat.count} />
            ))}
          </div>
        </section>
      )}

      {/* Topic Distribution */}
      {topicCounts.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold text-zinc-800 dark:text-zinc-200">
            Topic Distribution
          </h2>
          <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
            <div className="space-y-2">
              {topicCounts.map((t) => (
                <Bar key={t.topic} label={t.topic} count={t.count} max={maxTopicCount} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Last Ingest */}
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-zinc-800 dark:text-zinc-200">Last Ingest</h2>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
          {lastIngest ? (
            <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              Last feed fetch occurred at{" "}
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {formatDate(lastIngest)}
              </span>
            </div>
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No feeds have been fetched yet.
            </p>
          )}
        </div>
      </section>

      {/* Feed Status Table */}
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-zinc-800 dark:text-zinc-200">
          Feed Status ({allFeeds.length})
        </h2>

        {allFeeds.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
            No feeds configured.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
            <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-700">
              <thead className="bg-zinc-50 dark:bg-zinc-800">
                <tr>
                  <Th>Name</Th>
                  <Th>Category</Th>
                  <Th>Status</Th>
                  <Th>Last Fetched</Th>
                  <Th>ETag</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white dark:divide-zinc-700 dark:bg-zinc-900">
                {allFeeds.map((feed) => (
                  <tr
                    key={feed.id}
                    className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <Td>
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">
                        {feed.name}
                      </div>
                      <div className="max-w-xs truncate text-xs text-zinc-400 dark:text-zinc-500">
                        {feed.url}
                      </div>
                    </Td>
                    <Td>
                      <span className="inline-block rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {feed.category}
                      </span>
                    </Td>
                    <Td>
                      {feed.active ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 dark:text-zinc-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                          Inactive
                        </span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                      {formatDate(feed.lastFetchedAt)}
                    </Td>
                    <Td className="max-w-[120px] truncate text-xs text-zinc-400 dark:text-zinc-500">
                      {feed.etag ?? "—"}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active vs Inactive summary */}
      {inactiveFeeds.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold text-zinc-800 dark:text-zinc-200">
            Inactive Feeds ({inactiveFeeds.length})
          </h2>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
            <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-700">
              <thead className="bg-zinc-50 dark:bg-zinc-800">
                <tr>
                  <Th>Name</Th>
                  <Th>Category</Th>
                  <Th>Last Fetched</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white dark:divide-zinc-700 dark:bg-zinc-900">
                {inactiveFeeds.map((feed) => (
                  <tr
                    key={feed.id}
                    className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <Td>
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">
                        {feed.name}
                      </div>
                    </Td>
                    <Td>
                      <span className="inline-block rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {feed.category}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                      {formatDate(feed.lastFetchedAt)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
