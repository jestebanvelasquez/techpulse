const FAVICON_PALETTE = [
  "#7c3aed",
  "#2563eb",
  "#db2777",
  "#ea580c",
  "#0d9488",
  "#ca8a04",
  "#dc2626",
  "#0891b2",
];

const KNOWN_COLORS: Record<string, string> = {
  "github.com": "#24292f",
  "gitlab.com": "#fc6d26",
  "medium.com": "#000000",
  "dev.to": "#0a0a0a",
  "stackoverflow.com": "#f48024",
  "reddit.com": "#ff4500",
  "youtube.com": "#ff0000",
  "twitter.com": "#1da1f2",
  "x.com": "#000000",
  "linkedin.com": "#0a66c2",
  "arxiv.org": "#b31b1b",
  "paperswithcode.com": "#1a73e8",
  "huggingface.co": "#ffd21e",
  "aws.amazon.com": "#ff9900",
  "cloud.google.com": "#4285f4",
  "azure.microsoft.com": "#0078d4",
  "news.ycombinator.com": "#ff6600",
  "lobste.rs": "#ac130d",
  "python.org": "#3776ab",
  "pypi.org": "#3776ab",
  "npmjs.com": "#cb3837",
  "docker.com": "#2496ed",
  "kubernetes.io": "#326ce5",
  "react.dev": "#087ea4",
  "nextjs.org": "#000000",
  "tailwindcss.com": "#06b6d4",
  "typescriptlang.org": "#3178c6",
  "rust-lang.org": "#000000",
  "go.dev": "#00add8",
  "jupyter.org": "#f37626",
  "pytorch.org": "#ee4c2c",
  "tensorflow.org": "#ff6f00",
  "keras.io": "#d00000",
};

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

function deriveInitials(domain: string): string {
  const parts = domain.replace(/^www\./, "").split(".");
  const primary = parts[0] ?? "";
  if (primary.length >= 2) {
    return primary.slice(0, 2).toUpperCase();
  }
  if (primary.length === 1) {
    return (primary + (parts[1]?.[0] ?? "")).toUpperCase();
  }
  return "?";
}

export interface FaviconProps {
  source: string;
  size?: number;
}

export function Favicon({ source, size = 18 }: FaviconProps) {
  const domain = source
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
  const initials = deriveInitials(domain);
  const color =
    KNOWN_COLORS[domain] ?? FAVICON_PALETTE[hashString(domain) % FAVICON_PALETTE.length];

  return (
    <span
      className="inline-flex flex-shrink-0 items-center justify-center rounded font-bold leading-none text-white"
      style={{
        width: size,
        height: size,
        borderRadius: 5,
        backgroundColor: color,
        fontSize: Math.max(8, size * 0.4),
        fontFamily: "var(--font-plex-mono), monospace",
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
