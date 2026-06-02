export interface SourceBadgeProps {
  source: string;
}

export function SourceBadge({ source }: SourceBadgeProps) {
  return (
    <span
      className="inline-flex items-center text-xs font-medium text-stone-500 dark:text-stone-400"
      style={{ fontFamily: "var(--font-plex-mono), monospace" }}
    >
      {source}
    </span>
  );
}
