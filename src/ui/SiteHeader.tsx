"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { SearchBar } from "@/ui/SearchBar";
import { ThemeToggle } from "@/ui/ThemeToggle";
import { TopicFilterSection } from "@/ui/TopicFilterSection";
import type { Topic } from "@/domain/entities";

interface SiteHeaderProps {
  activeTopic?: Topic;
  showSearch?: boolean;
}

export function SiteHeader({ activeTopic, showSearch = true }: SiteHeaderProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleTopicClick = useCallback(
    (topic: Topic | undefined) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("page");
      if (topic) {
        params.set("topic", topic);
      } else {
        params.delete("topic");
      }
      const qs = params.toString();
      router.push(qs ? `/?${qs}` : "/");
    },
    [router, searchParams],
  );

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-stone-50/80 backdrop-blur-xl saturate-150 dark:border-stone-800 dark:bg-stone-950/80">
      {/* Row 1: Brand + Search + Theme */}
      <div className="mx-auto flex h-16 max-w-[860px] items-center gap-5 px-6">
        <Link href="/" className="flex flex-shrink-0 items-baseline gap-2.5 no-underline">
          <span
            className="font-serif text-[22px] font-semibold leading-none tracking-tight text-stone-900 dark:text-stone-100"
            style={{ fontFamily: "var(--font-newsreader), serif" }}
          >
            TechPulse
          </span>
          <span
            className="inline-block h-[7px] w-[7px] animate-pulse rounded-full bg-pink-500"
            aria-hidden="true"
          />
          <span className="hidden text-[11px] font-medium uppercase tracking-[0.04em] text-stone-400 dark:text-stone-500 sm:inline">
            AI · Dev · Infra
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          {showSearch && <SearchBar />}
          <ThemeToggle />
        </div>
      </div>

      {/* Row 2: Topic nav */}
      <div className="border-t border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-950">
        <div className="mx-auto max-w-[860px] px-6">
          <TopicFilterSection activeTopic={activeTopic} onTopicClick={handleTopicClick} />
        </div>
      </div>
    </header>
  );
}
