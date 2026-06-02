# TechPulse — Tech News Aggregator

Agregador de noticias de tecnología enfocado en **IA, programación, arquitectura de software y despliegue**. Construido con Next.js App Router y SQLite.

## Architecture

TechPulse follows a lightweight hexagonal architecture inspired by a restaurant kitchen:

| Layer             | Role                                               | Analogy                         |
| ----------------- | -------------------------------------------------- | ------------------------------- |
| `domain/`         | Core entities and pure business logic              | The recipes                     |
| `application/`    | Use cases (ingest, search, enrich)                 | The chef's workflow             |
| `infrastructure/` | Adapters (RSS parser, database, AI client)         | The pantry and tools            |
| `app/`            | Next.js App Router (routes, layouts, API handlers) | The waiter serving the customer |
| `ui/`             | Reusable React components                          | The plates and presentation     |

**Dependency rule:** `domain` never imports from outside; `application` imports `domain`; `infrastructure` and `app` import `application`. Never the reverse.

## Tech Stack

- **[Next.js](https://nextjs.org/) 16** — App Router, SSR + ISR
- **[TypeScript](https://www.typescriptlang.org/)** — strict mode
- **[Tailwind CSS](https://tailwindcss.com/) 4** — styling
- **[SQLite](https://www.sqlite.org/) + [Drizzle ORM](https://orm.drizzle.team/)** — persistence
- **[better-sqlite3](https://github.com/WiseLibs/better-sqlite3)** — database driver
- **[rss-parser](https://github.com/rbren/rss-parser)** — RSS/Atom feed ingestion
- **[Vitest](https://vitest.dev/)** — testing
- **[Zod](https://zod.dev/)** — validation (env, API params, RSS parsing)

## Quick Start

```bash
# Install dependencies
pnpm install

# Apply database migrations
pnpm drizzle-kit migrate

# Seed the feeds (required before first ingest)
npx tsx scripts/seed-feeds.ts

# Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
DATABASE_URL=file:./dev.db
CRON_SECRET=change-me
FEATURE_AI_ENRICH=false
ANTHROPIC_API_KEY=
AI_MODEL=claude-sonnet-4-20250514
AI_DAILY_ENRICH_LIMIT=200
ISR_REVALIDATE_SECONDS=900
```

## Feature Flags

| Flag                | Default | Description                                                                                               |
| ------------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `FEATURE_AI_ENRICH` | `false` | Enables AI-powered article summarization via Claude. When off, articles use raw descriptions as fallback. |

## Running Ingest

Trigger feed ingestion manually:

```bash
curl http://localhost:3000/api/cron/ingest
```

The response confirms how many feeds were fetched and articles inserted. You must have seeded feeds first (see Quick Start).

## Available Scripts

| Command          | Description                  |
| ---------------- | ---------------------------- |
| `pnpm dev`       | Start development server     |
| `pnpm build`     | Build for production         |
| `pnpm start`     | Start production server      |
| `pnpm lint`      | Run ESLint                   |
| `pnpm typecheck` | Run TypeScript type checking |
| `pnpm test`      | Run Vitest tests             |
| `pnpm format`    | Format code with Prettier    |

## Verification

Before committing, run the canonical check command:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

## RSS Feed

TechPulse exposes its own RSS feed at `/feed.xml` containing the latest 50 articles. The feed is available at:

```
https://techpulse.app/feed.xml
```

## Sitemap

A dynamically generated sitemap is available at `/sitemap.xml`, listing all topic pages for search engine indexing.

## License

MIT
