export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const { getDb } = await import("@/infrastructure/db");

  const db = getDb();

  // Get latest 50 articles
  const rows = db.all<{
    id: string;
    title: string;
    url: string;
    source: string;
    published_at: string;
    summary: string | null;
  }>(
    `SELECT a.id, a.title, a.url, a.source, a.published_at, a.summary
     FROM articles a
     ORDER BY a.published_at DESC
     LIMIT 50`,
  );

  // Build RSS XML
  const items = rows
    .map(
      (row) => `
    <item>
      <title><![CDATA[${row.title}]]></title>
      <link>${escapeXml(row.url)}</link>
      <description><![CDATA[${row.summary ?? ""}]]></description>
      <pubDate>${new Date(row.published_at).toUTCString()}</pubDate>
      <guid isPermaLink="false">${escapeXml(row.id)}</guid>
      <source>${escapeXml(row.source)}</source>
    </item>`,
    )
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TechPulse — Tech News Aggregator</title>
    <link>https://techpulse.app</link>
    <description>Latest news in AI, programming, architecture, and deployment</description>
    <language>en</language>
    <atom:link href="https://techpulse.app/feed.xml" rel="self" type="application/rss+xml"/>
    ${items}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "s-maxage=900, stale-while-revalidate",
    },
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
