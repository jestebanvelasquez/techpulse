import { NextResponse } from "next/server";
import { SearchParamsSchema } from "@/application/contracts/search-schemas";
import { searchArticles } from "@/application/search-articles";
import { logger } from "@/observability/logger";

/**
 * GET /api/search
 *
 * Full-text search endpoint for TechPulse articles.
 * Supports query, topic, category, page, and pageSize params.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const url = new URL(request.url);
    const rawParams = Object.fromEntries(url.searchParams);

    const parsed = SearchParamsSchema.safeParse(rawParams);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid search parameters", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const result = await searchArticles(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Search failed";
    logger.error("Search route error", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
