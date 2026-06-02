import type { Topic } from "@/domain/entities";

/**
 * Tailwind class strings for topic badges/chips.
 * These are detected by the JIT compiler because they appear as literal strings.
 */
export const TOPIC_CLASSES: Record<Topic, string> = {
  llm: "text-violet-700 bg-violet-100 dark:text-violet-300 dark:bg-violet-900/30",
  python: "text-blue-700 bg-blue-100 dark:text-blue-300 dark:bg-blue-900/30",
  agentic: "text-pink-700 bg-pink-100 dark:text-pink-300 dark:bg-pink-900/30",
  deployment:
    "text-orange-700 bg-orange-100 dark:text-orange-300 dark:bg-orange-900/30",
  architecture:
    "text-teal-700 bg-teal-100 dark:text-teal-300 dark:bg-teal-900/30",
  ml: "text-yellow-700 bg-yellow-100 dark:text-yellow-300 dark:bg-yellow-900/30",
  devops: "text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-900/30",
  general:
    "text-stone-500 bg-stone-100 dark:text-stone-400 dark:bg-stone-800/50",
};

/**
 * Dot colors for the colored circles next to topic names.
 * These use inline style because dot color varies per topic and cannot
 * be pre-bundled as JIT classes (dynamic at runtime based on user click).
 */
export const TOPIC_DOT_COLORS: Record<Topic, string> = {
  llm: "#7c3aed",
  python: "#2563eb",
  agentic: "#db2777",
  deployment: "#ea580c",
  architecture: "#0d9488",
  ml: "#ca8a04",
  devops: "#dc2626",
  general: "#78716c",
};

export const LABEL_MAP: Record<Topic, string> = {
  llm: "LLM",
  python: "Python",
  agentic: "Agentic",
  deployment: "Deployment",
  architecture: "Architecture",
  ml: "ML",
  devops: "DevOps",
  general: "General",
};
