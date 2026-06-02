"use client";

export interface FavoriteButtonProps {
  topic: string;
  isFavorite: boolean;
  onToggle: (topic: string) => void;
  size?: "sm" | "md";
}

const SIZE_MAP = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
};

export function FavoriteButton({ topic, isFavorite, onToggle, size = "sm" }: FavoriteButtonProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle(topic);
      }}
      aria-label={isFavorite ? `Remove ${topic} from favorites` : `Add ${topic} to favorites`}
      className={`inline-flex items-center justify-center rounded-full transition-colors hover:scale-110 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-1 focus:ring-offset-transparent ${
        isFavorite
          ? "text-amber-500 hover:text-amber-600"
          : "text-stone-300 hover:text-amber-400 dark:text-stone-600 dark:hover:text-amber-400"
      }`}
    >
      <svg
        className={`${SIZE_MAP[size]} transition-all`}
        viewBox="0 0 24 24"
        fill={isFavorite ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    </button>
  );
}
