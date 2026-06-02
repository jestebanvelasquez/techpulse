/**
 * Quality score calculator for articles.
 *
 * Returns a score 0–100 based on:
 * - Content length (0-30 pts)
 * - Code ratio (0-20 pts)
 * - Title quality (0-15 pts)
 * - Spam signal absence (0-20 pts)
 * - Source reputation (0-20 pts)
 *
 * Higher is better.
 */

// Known high-quality sources mapped to bonus points.
// Hostname matching against article source (which is a hostname).
const HIGH_REPUTATION_SOURCES = new Map([
  ["aws.amazon.com", 20],
  ["kubernetes.io", 20],
  ["docker.com", 20],
  ["www.docker.com", 20],
  ["python.org", 20],
  ["blog.python.org", 20],
  ["martinfowler.com", 20],
]);

const MEDIUM_REPUTATION_SOURCES = new Map([
  ["news.ycombinator.com", 10],
  ["hnrss.org", 10],
]);

const LOW_REPUTATION_SOURCES = new Map([["dev.to", 5]]);

export interface QualityInput {
  title: string;
  rawContent: string;
  source: string;
}

/**
 * Detect code blocks in content.
 * Counts lines that are >50% non-alphabetic characters as "code lines".
 */
function computeCodeRatio(content: string): number {
  const lines = content.split("\n");
  if (lines.length === 0) return 0;

  let codeLines = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;

    const nonAlpha = [...trimmed].filter((ch) => !/[a-zA-Z]/.test(ch) && !/\s/.test(ch)).length;
    if (nonAlpha / trimmed.length > 0.5) {
      codeLines++;
    }
  }

  return codeLines / lines.length;
}

function computeContentLengthScore(content: string): number {
  const len = content.length;
  if (len < 50) return 0;
  if (len >= 200 && len <= 2000) return 30;
  if (len < 200) {
    // Linear scale from 50→0 to 200→30
    return Math.round(((len - 50) / 150) * 30);
  }
  // len > 2000: gradual decline
  if (len > 10000) return 10;
  // 2000–10000: linear from 30 down to 10
  return Math.round(30 - ((len - 2000) / 8000) * 20);
}

function computeCodeRatioScore(content: string): number {
  const ratio = computeCodeRatio(content);
  if (ratio < 0.1) return 20;
  if (ratio > 0.4) return 0;
  // 0.1–0.4: linear from 20 down to 0
  return Math.round(20 - ((ratio - 0.1) / 0.3) * 20);
}

function computeTitleScore(title: string): number {
  let score = 0;

  // Minimum length: 10 chars for full points
  if (title.length >= 10) {
    score += 10;
  } else if (title.length >= 5) {
    score += 5;
  }

  // Not ALL CAPS bonus (5 pts)
  const upperChars = [...title].filter((ch) => /[A-Z]/.test(ch)).length;
  const lowerChars = [...title].filter((ch) => /[a-z]/.test(ch)).length;
  if (lowerChars > 0 && upperChars / (upperChars + lowerChars) < 0.8) {
    score += 5;
  }

  return score;
}

function computeSourceReputationScore(source: string): number {
  // Try exact match first
  const exact = HIGH_REPUTATION_SOURCES.get(source);
  if (exact !== undefined) return exact;

  const medium = MEDIUM_REPUTATION_SOURCES.get(source);
  if (medium !== undefined) return medium;

  const low = LOW_REPUTATION_SOURCES.get(source);
  if (low !== undefined) return low;

  // Check partial hostname matches for high-rep sources
  for (const [host, pts] of HIGH_REPUTATION_SOURCES) {
    if (source.includes(host)) return pts;
  }
  for (const [host, pts] of MEDIUM_REPUTATION_SOURCES) {
    if (source.includes(host)) return pts;
  }

  // Default: 10 pts for unknown sources
  return 10;
}

/**
 * Calculate a quality score (0–100) for an article.
 *
 * The score is used as the primary sort criteria in search results
 * so that higher quality articles appear first.
 */
export function calculateQualityScore(article: QualityInput): number {
  const lengthScore = computeContentLengthScore(article.rawContent);
  const codeScore = computeCodeRatioScore(article.rawContent);
  const titleScore = computeTitleScore(article.title);
  const spamScore = 20; // Articles that reach this point passed the spam filter → 20 pts
  const sourceScore = computeSourceReputationScore(article.source);

  const total = lengthScore + codeScore + titleScore + spamScore + sourceScore;
  return Math.min(100, Math.max(0, total));
}
