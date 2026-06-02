import type { Feed } from "@/domain/entities";

function feedId(url: string): string {
  // Simple hash for feed IDs
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    const chr = url.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0; // Convert to 32bit integer
  }
  return `feed_${Math.abs(hash).toString(36)}`;
}

/**
 * Input shape for seed feeds.
 * Most fields are taken from Feed; `active` defaults to `true`
 * when omitted; `notes` is a non-persisted annotation.
 */
export interface SeedFeedInput {
  name: string;
  url: string;
  category: Feed["category"];
  active?: boolean;
  notes?: string;
}

export interface SeedFeed {
  name: string;
  url: string;
  category: Feed["category"];
  active: boolean;
  notes?: string;
}

export const SEED_FEEDS: SeedFeed[] = [
  // AI
  {
    name: "Hugging Face Blog",
    url: "https://huggingface.co/blog/feed.xml",
    category: "ai",
    active: true,
  },
  {
    name: "Google AI Blog",
    url: "https://blog.google/technology/ai/rss/",
    category: "ai",
    active: true,
  },
  {
    name: "BAIR (Berkeley AI Research)",
    url: "https://bair.berkeley.edu/blog/feed.xml",
    category: "ai",
    active: true,
  },
  {
    name: "MarkTechPost",
    url: "https://www.marktechpost.com/feed/",
    category: "ai",
    active: true,
  },
  {
    name: "Anthropic News",
    url: "https://anthropic.com/news/feed.xml",
    category: "ai",
    active: false,
    notes: "feed URL TBD",
  },
  // Programming
  {
    name: "Real Python",
    url: "https://realpython.com/atom.xml",
    category: "programming",
    active: true,
  },
  {
    name: "Python Insider",
    url: "https://blog.python.org/feeds/posts/default",
    category: "programming",
    active: true,
  },
  {
    name: "Dev.to (tag python)",
    url: "https://dev.to/feed/tag/python",
    category: "programming",
    active: true,
  },
  {
    name: "Hacker News",
    url: "https://hnrss.org/frontpage",
    category: "programming",
    active: true,
  },
  // Architecture
  {
    name: "Martin Fowler",
    url: "https://martinfowler.com/feed.atom",
    category: "architecture",
    active: true,
  },
  {
    name: "InfoQ Architecture",
    url: "https://feed.infoq.com/architecture-design/",
    category: "architecture",
    active: true,
  },
  {
    name: "The Pragmatic Engineer",
    url: "https://pragmaticengineer.com/feed.xml",
    category: "architecture",
    active: false,
    notes: "feed URL TBD",
  },
  // Deployment
  {
    name: "AWS News Blog",
    url: "https://aws.amazon.com/blogs/aws/feed/",
    category: "deployment",
    active: true,
  },
  {
    name: "Kubernetes Blog",
    url: "https://kubernetes.io/feed.xml",
    category: "deployment",
    active: true,
  },
  {
    name: "Docker Blog",
    url: "https://www.docker.com/blog/feed/",
    category: "deployment",
    active: true,
  },
];

export function generateFeedId(url: string): string {
  return feedId(url);
}
