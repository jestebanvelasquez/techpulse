"use client";

import type { Topic } from "@/domain/entities";
import { FavoriteButton } from "@/ui/FavoriteButton";

const TOPIC_COLORS: Record<Topic, string> = {
  llm: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  python: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  agentic: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  deployment: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  architecture: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300",
  ml: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
  devops: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  general: "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-300",
};

const LABEL_MAP: Record<Topic, string> = {
  llm: "LLM",
  python: "Python",
  agentic: "Agentic",
  deployment: "Deployment",
  architecture: "Architecture",
  ml: "ML",
  devops: "DevOps",
  general: "General",
};

export interface TopicChipsProps {
  topics: Topic[];
  activeTopic?: Topic;
  onTopicClick?: (topic: Topic | undefined) => void;
  size?: "sm" | "md";
  showFavorites?: boolean;
  favorites?: Topic[];
  onToggleFavorite?: (topic: Topic) => void;
}

export function TopicChips({
  topics,
  activeTopic,
  onTopicClick,
  size = "sm",
  showFavorites = false,
  favorites = [],
  onToggleFavorite,
}: TopicChipsProps) {
  const sizeClasses = size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs";

  return (
    <div className="flex flex-wrap gap-1.5">
      {topics.map((topic) => {
        const isActive = topic === activeTopic;
        const isFav = favorites.includes(topic);
        const baseColor = TOPIC_COLORS[topic];
        const activeClass = isActive
          ? "ring-2 ring-offset-1 ring-offset-white dark:ring-offset-zinc-900"
          : "opacity-80 hover:opacity-100";

        const label = LABEL_MAP[topic];

        if (onTopicClick) {
          return (
            <button
              key={topic}
              type="button"
              onClick={() => onTopicClick(isActive ? undefined : topic)}
              className={`inline-flex items-center gap-1 rounded-full font-medium transition-colors ${baseColor} ${activeClass} ${sizeClasses} cursor-pointer`}
            >
              {showFavorites && onToggleFavorite && (
                <FavoriteButton
                  topic={topic}
                  isFavorite={isFav}
                  onToggle={onToggleFavorite as (topic: string) => void}
                  size={size}
                />
              )}
              {label}
            </button>
          );
        }

        return (
          <span
            key={topic}
            className={`inline-flex items-center gap-1 rounded-full font-medium ${baseColor} ${activeClass} ${sizeClasses}`}
          >
            {showFavorites && onToggleFavorite && (
              <FavoriteButton
                topic={topic}
                isFavorite={isFav}
                onToggle={onToggleFavorite as (topic: string) => void}
                size={size}
              />
            )}
            {label}
          </span>
        );
      })}
    </div>
  );
}
