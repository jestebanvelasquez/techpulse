import { NextResponse } from "next/server";
import { env } from "@/config/env";
import { ingestFeeds } from "@/application/ingest-feeds";
import { logger } from "@/observability/logger";

/**
 * POST /api/cron/ingest
 *
 * Triggered by Vercel Cron Jobs (or any HTTP client with the correct
 * Authorization header). Requires a Bearer token matching CRON_SECRET.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    // 1. Check authorization
    const authHeader = request.headers.get("Authorization");
    if (!isAuthorized(authHeader)) {
      logger.warn("Unauthorized cron ingest attempt", {
        ip: request.headers.get("x-forwarded-for") ?? "unknown",
      });
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Run ingest
    logger.info("Cron ingest triggered via POST");
    const report = await ingestFeeds();

    // 3. Return report
    return NextResponse.json(report, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    logger.error("Cron ingest route failed", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * GET /api/cron/ingest
 *
 * Only available in development mode for manual testing.
 */
export async function GET(): Promise<NextResponse> {
  if (env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "GET is only available in development mode" },
      { status: 404 },
    );
  }

  try {
    logger.info("Cron ingest triggered via GET (dev mode)");
    const report = await ingestFeeds();
    return NextResponse.json(report, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    logger.error("Cron ingest GET route failed", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * Validate the Authorization header against CRON_SECRET.
 */
function isAuthorized(authHeader: string | null): boolean {
  if (!authHeader) {
    return false;
  }

  const expected = `Bearer ${env.CRON_SECRET}`;

  // Constant-time-ish comparison to avoid leaking the secret length via
  // timing side-channels (simple length check first for early exit).
  if (authHeader.length !== expected.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < authHeader.length; i++) {
    result |= authHeader.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return result === 0;
}
