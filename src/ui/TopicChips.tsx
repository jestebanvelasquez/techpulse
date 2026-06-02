"use client";

import type { Topic } from "@/domain/entities";
import { FavoriteButton } from "@/ui/FavoriteButton";
import { LABEL_MAP, TOPIC_CLASSES, TOPIC_DOT_COLORS } from "@/ui/topic-colors";

const DOT_SIZE = 6;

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
  const sizeClasses = size === "md" ? "px-3 py-1.5 text-sm gap-1.5" : "px-2 py-1 text-xs gap-1";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {topics.map((topic) => {
        const isActive = topic === activeTopic;
        const isFav = favorites.includes(topic);
        const cls = TOPIC_CLASSES[topic];
        const dotColor = TOPIC_DOT_COLORS[topic];
        const label = LABEL_MAP[topic];

        if (onTopicClick) {
          return (
            <button
              key={topic}
              type="button"
              onClick={() => onTopicClick(isActive ? undefined : topic)}
              className={`inline-flex items-center rounded-full font-medium transition-all duration-150 cursor-pointer ${cls} ${sizeClasses} ${
                isActive ? "" : "hover:bg-stone-100 dark:hover:bg-stone-800"
              }`}
            >
              {showFavorites && onToggleFavorite && (
                <FavoriteButton
                  topic={topic}
                  isFavorite={isFav}
                  onToggle={onToggleFavorite as (topic: string) => void}
                  size={size}
                />
              )}
              <span
                className="inline-block rounded-full"
                style={{
                  width: DOT_SIZE,
                  height: DOT_SIZE,
                  backgroundColor: dotColor,
                }}
                aria-hidden="true"
              />
              {label}
            </button>
          );
        }

        return (
          <span
            key={topic}
            className={`inline-flex items-center rounded-full font-medium ${cls} ${sizeClasses}`}
          >
            {showFavorites && onToggleFavorite && (
              <FavoriteButton
                topic={topic}
                isFavorite={isFav}
                onToggle={onToggleFavorite as (topic: string) => void}
                size={size}
              />
            )}
            <span
              className="inline-block rounded-full"
              style={{
                width: DOT_SIZE,
                height: DOT_SIZE,
                backgroundColor: dotColor,
              }}
              aria-hidden="true"
            />
            {label}
          </span>
        );
      })}
    </div>
  );
}
