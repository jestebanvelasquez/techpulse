import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/config/env";
import { logger } from "@/observability/logger";

const anthropic = new Anthropic({
  apiKey: env.ANTHROPIC_API_KEY,
  timeout: 30_000, // 30s timeout
});

export interface AIEnrichmentResult {
  summary: string;
  topics: string[];
}

/**
 * Call Anthropic Claude to generate a summary and refined topics for an article.
 * Returns null on any error (API failure, invalid response, rate limit).
 * Never throws.
 */
export async function enrichWithAI(
  title: string,
  content: string,
): Promise<AIEnrichmentResult | null> {
  // Truncate content to avoid excessive token usage (max 4000 chars)
  const truncated = content.slice(0, 4000);

  // Build the prompt
  const prompt = buildEnrichmentPrompt(title, truncated);

  // Retry logic with exponential backoff
  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 10_000);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      const response = await anthropic.messages.create({
        model: env.AI_MODEL,
        max_tokens: 512,
        messages: [{ role: "user", content: prompt }],
      });

      // Extract text from response
      const textBlock = response.content.find((block) => block.type === "text");
      if (!textBlock) {
        logger.warn("Anthropic response missing text block");
        return null;
      }

      // Parse JSON from response
      const result = parseEnrichmentResponse(textBlock.text);
      if (!result) {
        logger.warn("Failed to parse enrichment response", { title });
        return null;
      }

      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry on auth errors
      if (lastError.message.includes("401") || lastError.message.includes("auth")) {
        logger.error("Anthropic auth error", { error: lastError.message });
        return null;
      }

      // Don't retry on invalid request
      if (lastError.message.includes("400")) {
        logger.warn("Anthropic invalid request", {
          error: lastError.message,
        });
        return null;
      }

      logger.warn(`Anthropic attempt ${attempt + 1} failed`, {
        error: lastError.message,
        attempt: attempt + 1,
      });
    }
  }

  logger.error("Anthropic enrichment failed after retries", {
    error: lastError?.message,
    title,
  });
  return null;
}

function buildEnrichmentPrompt(title: string, content: string): string {
  return `You are an AI assistant for a tech news aggregator. Analyze the following article and return a JSON object with two fields:

1. "summary": A 2-3 sentence summary of the article in English (concise, factual)
2. "topics": An array of topic tags from this list (choose the most relevant 1-3):
   ["llm", "python", "agentic", "deployment", "architecture", "ml", "devops", "general"]

Rules:
- The summary MUST be in English, 2-3 sentences
- Topics must be from the allowed list only
- If you are unsure about the topic, use "general"
- Return ONLY valid JSON, no markdown, no explanation

Title: ${title}

Content: ${content.slice(0, 3000)}`;
}

function parseEnrichmentResponse(text: string): AIEnrichmentResult | null {
  try {
    // Try to extract JSON from the response (handle markdown-wrapped JSON)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch?.[0] ?? text;
    const parsed = JSON.parse(jsonStr);

    // Validate with Zod in the use case — here just check basic shape
    if (typeof parsed.summary === "string" && Array.isArray(parsed.topics)) {
      return {
        summary: parsed.summary.trim(),
        topics: parsed.topics.filter((t: unknown) => typeof t === "string"),
      };
    }

    return null;
  } catch {
    return null;
  }
}
