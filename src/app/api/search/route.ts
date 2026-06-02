import { NextResponse } from "next/server";
import { SearchParamsSchema } from "@/application/contracts/search-schemas";
import { searchArticles } from "@/application/search-articles";
import { logger } from "@/observability/logger";

// ─── Rate Limiter ──────────────────────────────────────────────────────────────

const requestCounts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 60; // requests per minute
const WINDOW_MS = 60_000; // 1 minute

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = requestCounts.get(ip);

  if (!entry || now > entry.resetAt) {
    requestCounts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: RATE_LIMIT - 1 };
  }

  if (entry.count >= RATE_LIMIT) {
    return { allowed: false, remaining: 0 };
  }

  entry.count++;
  return { allowed: true, remaining: RATE_LIMIT - entry.count };
}

// ─── Handler ───────────────────────────────────────────────────────────────────

/**
 * GET /api/search
 *
 * Full-text search endpoint for TechPulse articles.
 * Supports query, topic, category, page, and pageSize params.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    // Rate limit check
    const ip = request.headers.get("x-forwarded-for") ?? "unknown";
    const { allowed, remaining } = checkRateLimit(ip);

    if (!allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        {
          status: 429,
          headers: {
            "Retry-After": "60",
            "X-RateLimit-Limit": String(RATE_LIMIT),
            "X-RateLimit-Remaining": "0",
          },
        },
      );
    }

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
    return NextResponse.json(result, {
      headers: {
        "X-RateLimit-Limit": String(RATE_LIMIT),
        "X-RateLimit-Remaining": String(remaining),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Search failed";
    logger.error("Search route error", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
