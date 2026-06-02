'use client';

import type { Topic } from '@/domain/entities';
import { TOPICS } from '@/domain';
import { useFavoriteTopics } from '@/ui/hooks/useFavoriteTopics';
import { TopicChips } from '@/ui/TopicChips';

interface FavoriteTopicsSectionProps {
  activeTopic?: Topic;
  onTopicClick?: (topic: Topic | undefined) => void;
}

export function FavoriteTopicsSection({
  activeTopic,
  onTopicClick,
}: FavoriteTopicsSectionProps) {
  const { favorites, toggleFavorite } = useFavoriteTopics();

  if (favorites.length === 0) {
    return null;
  }

  // Show favorites in the order they appear in TOPICS, filtering to only favorites
  const orderedFavorites = TOPICS.filter((t) => favorites.includes(t));

  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center gap-2">
        <svg
          className="h-4 w-4 text-amber-500"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Your Favorite Topics
        </h2>
      </div>
      <TopicChips
        topics={orderedFavorites}
        activeTopic={activeTopic}
        onTopicClick={onTopicClick}
        size="sm"
        showFavorites
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
      />
    </section>
  );
}
