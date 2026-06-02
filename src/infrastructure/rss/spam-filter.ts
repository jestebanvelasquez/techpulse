/**
 * Spam / affiliate-link detection filter.
 *
 * Detects articles with spam signals in their title or content:
 * - Affiliate patterns ("earn", "commission", "referral", etc.)
 * - Excessive CTAs ("click here", "sign up now", etc.)
 * - Known spam keywords
 * - "Make money quick" patterns
 *
 * An article is considered spam when **2 or more** signals match.
 */

export interface SpamResult {
  isSpam: boolean;
  reasons: string[];
}

/**
 * Each signal is a list of case-insensitive regex patterns.
 * A signal matches if ANY of its patterns are found in the text.
 */
const SPAM_SIGNALS: Array<{ name: string; patterns: RegExp[] }> = [
  {
    name: "affiliate",
    patterns: [
      /\bearn\b/i,
      /\bcommission\b/i,
      /\breferral\b/i,
      /\baffiliate\b/i,
      /\bget\s+paid\b/i,
    ],
  },
  {
    name: "cta-pressure",
    patterns: [
      /\bclick\s+here\b/i,
      /\bsign\s+up\s+now\b/i,
      /\blimited\s+time\b/i,
      /\bact\s+now\b/i,
      /\bdon'?t\s+miss\s+out\b/i,
    ],
  },
  {
    name: "quick-money",
    patterns: [
      /\bmake\s+money\b/i,
      /\bpassive\s+income\b/i,
      /\bwork\s+from\s+home\b/i,
      /\bget\s+rich\b/i,
      /\beasy\s+money\b/i,
    ],
  },
  {
    name: "known-spam-brands",
    patterns: [/\bpulsebit\b/i, /\bagent.exchange\b/i, /\bglobal\s+api\b/i],
  },
];

/**
 * Check if an article exhibits spam signals in its title or content.
 *
 * @param title  — Article title
 * @param content — Article body / raw content
 * @returns `SpamResult` with `isSpam: true` and `reasons[]` if ≥ 2 signals match
 */
export function detectSpam(title: string, content: string): SpamResult {
  const combined = `${title} ${content}`;
  const matchedSignals: string[] = [];

  for (const signal of SPAM_SIGNALS) {
    for (const pattern of signal.patterns) {
      if (pattern.test(combined)) {
        matchedSignals.push(signal.name);
        break; // one match per signal group is enough
      }
    }
  }

  if (matchedSignals.length >= 2) {
    return { isSpam: true, reasons: matchedSignals };
  }

  return { isSpam: false, reasons: [] };
}
