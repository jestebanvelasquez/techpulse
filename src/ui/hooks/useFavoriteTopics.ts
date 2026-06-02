'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Topic } from '@/domain/entities';

const STORAGE_KEY = 'techpulse-favorite-topics';

export function useFavoriteTopics(): {
  favorites: Topic[];
  isFavorite: (topic: Topic) => boolean;
  toggleFavorite: (topic: Topic) => void;
  clearFavorites: () => void;
} {
  const [favorites, setFavorites] = useState<Topic[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setFavorites(parsed);
        }
      }
    } catch {
      // localStorage not available or corrupted
    }
  }, []);

  const isFavorite = useCallback(
    (topic: Topic): boolean => {
      return favorites.includes(topic);
    },
    [favorites],
  );

  const toggleFavorite = useCallback((topic: Topic) => {
    setFavorites((prev) => {
      const next = prev.includes(topic)
        ? prev.filter((t) => t !== topic)
        : [...prev, topic];

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // localStorage full or unavailable
      }

      return next;
    });
  }, []);

  const clearFavorites = useCallback(() => {
    setFavorites([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return { favorites, isFavorite, toggleFavorite, clearFavorites };
}
