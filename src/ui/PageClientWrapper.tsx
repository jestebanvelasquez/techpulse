'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import type { Topic } from '@/domain/entities';
import { FavoriteTopicsSection } from '@/ui/FavoriteTopicsSection';

interface PageClientWrapperProps {
  activeTopic?: Topic;
}

export function PageClientWrapper({ activeTopic }: PageClientWrapperProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleTopicClick = useCallback(
    (topic: Topic | undefined) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete('page');
      if (topic) {
        params.set('topic', topic);
      } else {
        params.delete('topic');
      }
      const qs = params.toString();
      router.push(qs ? `/?${qs}` : '/');
    },
    [router, searchParams],
  );

  return (
    <FavoriteTopicsSection activeTopic={activeTopic} onTopicClick={handleTopicClick} />
  );
}
