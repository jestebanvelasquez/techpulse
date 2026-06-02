"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

export interface SearchBarProps {
  initialQuery?: string;
  onSearch?: (query: string) => void;
  placeholder?: string;
}

export function SearchBar({
  initialQuery = "",
  onSearch,
  placeholder = "Buscar: llm, python, agentic…",
}: SearchBarProps) {
  const [value, setValue] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = value.trim();
      if (onSearch) {
        onSearch(trimmed);
      } else {
        const params = new URLSearchParams();
        if (trimmed) {
          params.set("query", trimmed);
        }
        router.push(`/?${params.toString()}`);
      }
    },
    [value, onSearch, router],
  );

  const handleClear = useCallback(() => {
    setValue("");
    inputRef.current?.focus();
    if (onSearch) {
      onSearch("");
    } else {
      router.push("/");
    }
  }, [onSearch, router]);

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="relative max-w-[340px] flex-1"
    >
      <div className="relative">
        <svg
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-stone-500"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className="h-[38px] w-full rounded-[10px] border border-stone-200 bg-white py-0 pl-[38px] pr-3 text-sm text-stone-900 placeholder-stone-400 transition-all duration-200 focus:border-stone-400 focus:outline-none focus:ring-[3px] focus:ring-stone-400/20 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder-stone-500 dark:focus:border-stone-500 dark:focus:ring-stone-400/20"
          style={{ fontFamily: "var(--font-plex-sans), sans-serif" }}
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:text-stone-500 dark:hover:text-stone-300"
            aria-label="Clear search"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </form>
  );
}
