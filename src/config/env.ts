import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().default("file:./dev.db"),
  CRON_SECRET: z.string().default("change-me"),
  FEATURE_AI_ENRICH: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  ANTHROPIC_API_KEY: z.string().default(""),
  AI_MODEL: z.string().default("claude-sonnet-4-20250514"),
  AI_DAILY_ENRICH_LIMIT: z.coerce.number().default(200),
  ISR_REVALIDATE_SECONDS: z.coerce.number().default(900),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error("Invalid environment variables:", result.error.flatten());
    // Return defaults in dev/test
    return envSchema.parse({});
  }
  return result.data;
}

export const env = loadEnv();
