'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import type { Topic } from '@/domain/entities';
import { TOPICS } from '@/domain';
import { TopicChips } from '@/ui/TopicChips';

interface TopicFilterSectionProps {
  activeTopic?: Topic;
}

export function TopicFilterSection({ activeTopic }: TopicFilterSectionProps) {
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
    <section className="mb-8">
      <TopicChips
        topics={TOPICS}
        activeTopic={activeTopic}
        onTopicClick={handleTopicClick}
        size="md"
      />
    </section>
  );
}
