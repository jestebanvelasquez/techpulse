# ROADMAP — TechPulse (AI/Programación/Arquitectura News Aggregator)

> Fuente única de verdad para OpenCode. Construir en orden de fases. Dentro de
> una fase, las tareas marcadas `∥` pueden ejecutarse en paralelo por subagentes.
> Cada fase termina con un DoD verificable. No avanzar de fase sin DoD verde.

---

## 0. Visión y decisiones cerradas

**Producto:** Agregador web de noticias de tecnología enfocado en IA, programación,
arquitectura de software y despliegue. El usuario busca por tema (LLM, Python,
Agentic, Deployment, etc.) y obtiene las últimas noticias ordenadas por fecha.

**Analogía operativa (cocina):**

- `cocina` = el agregador (orquesta todo)
- `proveedores` = feeds RSS/Atom (la materia prima)
- `despensa` = base de datos / store de artículos normalizados
- `estaciones` = ingest, search, ranking, IA-enrich (cada una un módulo)
- `chef` = capa de enriquecimiento IA (resúmenes + tags), feature-flagged
- `mesero` = capa Next.js que sirve al usuario

**Decisiones cerradas (no reabrir sin ADR):**

| #   | Decisión           | Valor                                                          |
| --- | ------------------ | -------------------------------------------------------------- |
| D1  | Fuente de datos    | RSS/Atom feeds (sin API keys de pago)                          |
| D2  | Stack              | Next.js 15 (App Router, SSR + ISR), TypeScript                 |
| D3  | Enriquecimiento IA | Sí, **feature-flagged** (`FEATURE_AI_ENRICH`), default OFF     |
| D4  | Proveedor IA       | Anthropic Claude (cuando flag ON)                              |
| D5  | Persistencia       | SQLite + Drizzle ORM (migrable a Postgres)                     |
| D6  | Búsqueda           | Full-text local (SQLite FTS5) en v1; pgvector/embeddings en v2 |
| D7  | Actualización      | Cron/route handler programado (revalidación ISR)               |
| D8  | Despliegue         | Vercel (target primario), Docker como fallback                 |

**No-objetivos v1:** auth de usuarios, comentarios, paywall, app móvil nativa,
recomendación personalizada por usuario.

---

## 1. Convenciones técnicas

- **Lenguaje:** TypeScript estricto (`strict: true`, `noUncheckedIndexedAccess: true`).
- **Runtime:** Node 22 LTS. Package manager: `pnpm`.
- **Estructura (hexagonal ligera):**

  ```
  src/
    app/                 # Next.js App Router (rutas, layouts, route handlers)
    domain/              # Entidades + lógica pura (Article, Feed, Topic, Score)
    application/         # Casos de uso (IngestFeeds, SearchArticles, EnrichArticle)
    infrastructure/      # Adaptadores: rss-parser, db (drizzle), anthropic, cache
    ui/                  # Componentes React reutilizables
    config/              # env, feature flags, lista de feeds semilla
    observability/       # logger, métricas de ingest
  tests/                 # unit + integration
  drizzle/               # migraciones
  ```

- **Regla de dependencias:** `domain` no importa nada de afuera; `application`
  importa `domain`; `infrastructure` y `app` importan `application`. Nunca al revés.
- **Validación:** Zod en todos los bordes (parseo RSS, env, params de búsqueda).
- **Errores:** nunca `throw` desnudo en ingest; envolver en `Result<T, IngestError>`.
- **CI:** `pnpm lint` (eslint) + `pnpm typecheck` (tsc) + `pnpm test` + `pnpm build`.
- **Comando de verificación canónico:**

  ```
  pnpm prettier --check . && pnpm lint && pnpm typecheck && pnpm test && pnpm build
  ```

---

## 2. Modelo de dominio (referencia para todas las fases)

```
Article {
  id: string (hash estable de url)
  title: string
  url: string (canónica, deduplicada)
  source: string (nombre del feed)
  topics: Topic[]           # clasificación
  publishedAt: Date
  fetchedAt: Date
  summary: string | null    # null si IA OFF; raw description como fallback
  rawContent: string
  aiEnriched: boolean
}

Feed {
  id: string
  name: string
  url: string
  category: 'ai' | 'programming' | 'architecture' | 'deployment'
  active: boolean
  lastFetchedAt: Date | null
  etag: string | null       # para fetch condicional
}

Topic = 'llm' | 'python' | 'agentic' | 'deployment' | 'architecture'
      | 'ml' | 'devops' | 'general'   # extensible vía tabla
```

---

## FASE 1 — Esqueleto + dominio (fundación)

**Objetivo:** Proyecto Next.js arranca, dominio modelado, CI verde, sin datos reales.

Tareas:

- [1.1] Scaffold `create-next-app` (App Router, TS, Tailwind, ESLint). Configurar
  `strict`, prettier, estructura de carpetas de §1.
- [1.2] ∥ Definir entidades de dominio (`Article`, `Feed`, `Topic`) + esquemas Zod.
- [1.3] ∥ Configurar Drizzle + SQLite, schema de tablas `articles`, `feeds`,
  `article_topics`. Primera migración.
- [1.4] ∥ `config/env.ts` con validación Zod de variables. `config/flags.ts` con
  `FEATURE_AI_ENRICH` (default false). `config/seed-feeds.ts` con ~15 feeds semilla
  (ver Apéndice A).
- [1.5] Logger estructurado en `observability/`.
- [1.6] Setup de tests (vitest) + primer test de dominio.

**DoD:** `pnpm build` y `pnpm test` verdes. Migración aplica. `/` renderiza un
placeholder. Sin warnings de tipos.

---

## FASE 2 — Ingesta RSS (la estación crítica)

**Objetivo:** Traer, parsear, normalizar y persistir artículos desde los feeds.

Tareas:

- [2.1] Adaptador `infrastructure/rss/feed-parser.ts` usando `rss-parser`.
  Manejar RSS 2.0 y Atom. Tolerar feeds malformados (no romper el batch).
- [2.2] ∥ Normalizador: limpiar HTML del summary, extraer fecha canónica,
  generar `id` = hash(url canónica), strip de tracking params en URL.
- [2.3] ∥ Deduplicación: por `id` y por similitud de título (Levenshtein > umbral).
- [2.4] Caso de uso `application/ingest-feeds.ts`: itera feeds activos, fetch
  condicional con ETag/If-Modified-Since, upsert en DB, registra métricas.
- [2.5] Route handler `app/api/cron/ingest/route.ts` protegido por `CRON_SECRET`.
  Configurar `vercel.json` con schedule (cada 30 min).
- [2.6] ∥ Tests de integración con fixtures de feeds (XML guardados en `tests/fixtures/`).

**DoD:** Ejecutar ingest poblando la DB con artículos reales de ≥10 feeds.
Re-ejecutar no duplica. Feed caído no rompe el resto. Métricas logueadas.

**Paralelización sugerida:** subagente-A en [2.1+2.4+2.5] (pipeline), subagente-B
en [2.2+2.3] (normalización/dedup), subagente-C en [2.6] (fixtures+tests).

---

## FASE 3 — Clasificación por tema (sin IA todavía)

**Objetivo:** Asignar `topics` a cada artículo con reglas deterministas (barato,
sin depender del flag de IA).

Tareas:

- [3.1] `domain/classify/keyword-rules.ts`: diccionario tema→keywords/regex
  (llm, python, agentic, deployment, architecture…). Score por coincidencias en
  título (peso alto) y contenido (peso bajo).
- [3.2] ∥ Aplicar clasificación en el pipeline de ingest (post-normalización).
- [3.3] ∥ Tabla `article_topics` poblada. Un artículo puede tener N topics.
- [3.4] Tests: dado un set de títulos conocidos, los topics esperados se asignan.

**DoD:** Cada artículo ingerido tiene ≥1 topic. Búsqueda futura por topic tendrá
resultados. Cobertura razonable (>80% no caen solo en ‘general’).

---

## FASE 4 — Búsqueda + API + UI base (el mesero)

**Objetivo:** Usuario busca por tema/texto y ve resultados ordenados por fecha.

Tareas:

- [4.1] SQLite FTS5: tabla virtual `articles_fts`, triggers de sync. Migración.
- [4.2] ∥ Caso de uso `application/search-articles.ts`: filtros por `topic`,
  `query` (full-text), `category`, paginación, orden por `publishedAt desc`.
- [4.3] ∥ Route handler `app/api/search/route.ts` con validación Zod de params.
- [4.4] UI: página `/` con feed cronológico (Server Component + ISR
  `revalidate`). Página `/topic/[slug]` para cada tema. Barra de búsqueda.
- [4.5] ∥ Componentes `ui/`: `ArticleCard`, `TopicChips`, `SearchBar`,
  `SourceBadge`, estados de loading/empty/error.
- [4.6] ∥ Filtros rápidos (chips clicables): LLM, Python, Agentic, Deployment,
  Architecture. Indicador de “última actualización”.

**DoD:** Buscar “agentic” devuelve artículos relevantes recientes. `/topic/llm`
funciona. Página principal muestra lo más nuevo y revalida con ISR. Lighthouse
performance > 90.

**Paralelización:** subagente-A backend (4.1–4.3), subagente-B frontend (4.4–4.6).
Contrato = el schema de respuesta de `/api/search` (definir Zod primero, compartido).

---

## FASE 5 — Enriquecimiento IA (feature-flagged, el chef)

**Objetivo:** Cuando `FEATURE_AI_ENRICH=true`, generar resumen de 2-3 frases y
afinar tags vía Claude. Cuando OFF, todo sigue funcionando con fallback.

Tareas:

- [5.1] Adaptador `infrastructure/ai/anthropic-client.ts`. Llamada al endpoint
  Messages. Modelo configurable vía env. Manejo de rate limit + retry con backoff.
- [5.2] ∥ Caso de uso `application/enrich-article.ts`: prompt que pide summary +
  topics en JSON estricto. Validar salida con Zod. Si falla → fallback a no-IA.
- [5.3] ∥ Integrar en pipeline tras ingest, **solo si flag ON**. Batch con límite
  de concurrencia. Marcar `aiEnriched=true`. Idempotente (no re-enriquecer).
- [5.4] Control de costos: límite diario de enriquecimientos (env). Cola simple.
- [5.5] ∥ UI: badge “AI summary” en `ArticleCard` cuando aplica. Sin flag, mostrar
  description cruda recortada.
- [5.6] Tests: flag OFF → cero llamadas a Anthropic. Flag ON con mock → summary
  poblado y validado.

**DoD:** Con flag OFF la app es idéntica a Fase 4 y no toca Anthropic. Con flag ON

- key válida, artículos nuevos obtienen summary. Salida malformada no rompe ingest.

---

## FASE 6 — Robustez, observabilidad y despliegue

**Objetivo:** Listo para producción.

Tareas:

- [6.1] Dashboard interno `/admin/health` (sin auth en v1, o protegido por secret):
  estado de feeds, último ingest, conteo de artículos, errores recientes.
- [6.2] ∥ Manejo de feeds rotos: marcar inactivos tras N fallos, alerta en log.
- [6.3] ∥ Rate limiting básico en `/api/search` (evitar abuso).
- [6.4] ∥ SEO: metadata por página, sitemap, RSS de salida propio (meta-feed).
- [6.5] Dockerfile + docker-compose (fallback a Vercel). `.env.example` completo.
- [6.6] ∥ README con setup, arquitectura (incluir la analogía cocina), y cómo
  activar el flag de IA.
- [6.7] GitHub Actions: CI con el comando de verificación canónico.

**DoD:** Deploy en Vercel funcionando. Cron ingiere automáticamente. Health page
operativa. CI verde en main. README completo.

---

## FASE 7 — v2 (backlog, no construir aún)

- Búsqueda semántica con embeddings (pgvector / Postgres).
- Migración SQLite → Postgres.
- Deduplicación cross-source más fuerte (clustering de noticias del mismo evento).
- Alertas / suscripción por tema (email o webhook).
- Personalización ligera (topics favoritos en localStorage).
- Detección de tendencias (“trending in agentic this week”).

---

## Apéndice A — Feeds semilla (config/seed-feeds.ts)

> Verificar cada URL en build de Fase 1. Marcar `active:false` los que fallen.
> Categorías: ai | programming | architecture | deployment.

**AI / ML:**

- Hugging Face Blog — <https://huggingface.co/blog/feed.xml> — ai
- Google AI Blog — <https://blog.google/technology/ai/rss/> — ai
- The Berkeley AI Research (BAIR) — <https://bair.berkeley.edu/blog/feed.xml> — ai
- MarkTechPost — <https://www.marktechpost.com/feed/> — ai
- Anthropic News — (verificar feed disponible) — ai

**Programación / Python:**

- Real Python — <https://realpython.com/atom.xml> — programming
- Python Insider — <https://blog.python.org/feeds/posts/default> — programming
- Dev.to (tag) — <https://dev.to/feed/tag/python> — programming
- Hacker News (front) — <https://hnrss.org/frontpage> — programming

**Arquitectura de software:**

- Martin Fowler — <https://martinfowler.com/feed.atom> — architecture
- InfoQ Architecture — <https://feed.infoq.com/architecture-design/> — architecture
- The Pragmatic Engineer — (verificar feed público) — architecture

**Despliegue / DevOps:**

- AWS News Blog — <https://aws.amazon.com/blogs/aws/feed/> — deployment
- Kubernetes Blog — <https://kubernetes.io/feed.xml> — deployment
- Docker Blog — <https://www.docker.com/blog/feed/> — deployment

> Nota: las URLs de feeds cambian. En Fase 2 el pipeline debe tolerar 404/410 y
> el dashboard de Fase 6 debe exponer feeds caídos para mantenimiento manual.

---

## Apéndice B — Variables de entorno (.env.example)

```
DATABASE_URL=file:./dev.db
CRON_SECRET=change-me
FEATURE_AI_ENRICH=false
ANTHROPIC_API_KEY=
AI_MODEL=claude-sonnet-4-5
AI_DAILY_ENRICH_LIMIT=200
ISR_REVALIDATE_SECONDS=900
```

## Apéndice C — Orden de paralelización global

```
Fase 1 ─ secuencial (fundación, no paralelizar el scaffold)
Fase 2 ─ 3 subagentes (pipeline / normalización / tests)
Fase 3 ─ 2 subagentes (reglas / integración)
Fase 4 ─ 2 subagentes (backend / frontend) con contrato Zod compartido
Fase 5 ─ 2 subagentes (adaptador+caso de uso / UI+tests)
Fase 6 ─ paralelizable casi todo salvo el Dockerfile final
```

Cada subagente que toque un borde compartido (schema de DB, contrato de API)
debe leer el schema Zod correspondiente ANTES de empezar. Si dos tareas paralelas
modifican el mismo archivo, serializarlas.
