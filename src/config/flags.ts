import { env } from "./env";

export const flags = {
  aiEnrichEnabled: env.FEATURE_AI_ENRICH,
  isDev: env.NODE_ENV === "development",
  isTest: env.NODE_ENV === "test",
  isProd: env.NODE_ENV === "production",
} as const;
