"use client";

import Link from "next/link";
import type { Topic } from "@/domain/entities";
import { TOPICS } from "@/domain";
import { LABEL_MAP, TOPIC_DOT_COLORS } from "@/ui/topic-colors";

const DOT_SIZE = 6;

interface TopicFilterSectionProps {
  activeTopic?: Topic;
  onTopicClick?: (topic: Topic | undefined) => void;
}

export function TopicFilterSection({ activeTopic, onTopicClick }: TopicFilterSectionProps) {
  return (
    <nav
      className="flex items-center gap-2 overflow-x-auto py-3 [&::-webkit-scrollbar]:hidden"
      aria-label="Topic filter"
    >
      {/* "Todos" link — always links to / */}
      <Link
        href="/"
        className={`inline-flex shrink-0 items-center gap-[7px] rounded-full px-[13px] py-[6px] text-[13px] font-medium no-underline transition-all duration-[0.18s] ${
          !activeTopic
            ? "bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900"
            : "border border-stone-200 bg-transparent text-stone-500 hover:border-stone-300 hover:text-stone-800 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-600 dark:hover:text-stone-200"
        }`}
        style={{ whiteSpace: "nowrap" }}
      >
        Todos
      </Link>

      {TOPICS.map((topic) => {
        const isActive = topic === activeTopic;
        const dotColor = TOPIC_DOT_COLORS[topic];

        const linkClasses = `inline-flex shrink-0 items-center gap-[7px] rounded-full px-[13px] py-[6px] text-[13px] font-medium no-underline transition-all duration-[0.18s] ${
          isActive
            ? "bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900"
            : "border border-stone-200 bg-transparent text-stone-500 hover:border-stone-300 hover:text-stone-800 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-600 dark:hover:text-stone-200"
        }`;

        if (onTopicClick) {
          return (
            <button
              key={topic}
              type="button"
              onClick={() => onTopicClick(isActive ? undefined : topic)}
              className={linkClasses}
              style={{ whiteSpace: "nowrap" }}
            >
              <span
                className="inline-block shrink-0 rounded-full"
                style={{
                  width: DOT_SIZE,
                  height: DOT_SIZE,
                  backgroundColor: isActive ? undefined : dotColor,
                }}
                aria-hidden="true"
              />
              {LABEL_MAP[topic]}
            </button>
          );
        }

        return (
          <Link
            key={topic}
            href={`/topic/${topic}`}
            className={linkClasses}
            style={{ whiteSpace: "nowrap" }}
          >
            <span
              className="inline-block shrink-0 rounded-full"
              style={{
                width: DOT_SIZE,
                height: DOT_SIZE,
                backgroundColor: isActive ? undefined : dotColor,
              }}
              aria-hidden="true"
            />
            {LABEL_MAP[topic]}
          </Link>
        );
      })}
    </nav>
  );
}
