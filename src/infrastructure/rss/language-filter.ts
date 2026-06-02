/**
 * Language detection filter based on Unicode ranges.
 *
 * Detects if the title or content is written in a language that is NOT
 * English or Spanish (Latin-based). Uses character range heuristics:
 * - ≥40% CJK (Chinese/Japanese/Korean) → rejected
 * - ≥40% Cyrillic → rejected
 * - ≥40% Arabic → rejected
 * - Everything else (mainly Latin) → allowed
 */

// CJK Unified Ideographs + CJK Extension A + CJK Radicals
const CJK_RANGES = [
  [0x4e00, 0x9fff], // CJK Unified Ideographs
  [0x3400, 0x4dbf], // CJK Unified Ideographs Extension A
  [0x2e80, 0x2eff], // CJK Radicals Supplement
  [0x3040, 0x309f], // Hiragana (Japanese)
  [0x30a0, 0x30ff], // Katakana (Japanese)
  [0xac00, 0xd7af], // Hangul Syllables (Korean)
  [0x1100, 0x11ff], // Hangul Jamo (Korean)
  [0x3130, 0x318f], // Hangul Compatibility Jamo
  [0xff00, 0xffef], // Fullwidth forms (often used in CJK text)
];

const CYRILLIC_RANGES = [
  [0x0400, 0x04ff], // Cyrillic
  [0x0500, 0x052f], // Cyrillic Supplement
];

const ARABIC_RANGES = [
  [0x0600, 0x06ff], // Arabic
  [0x0750, 0x077f], // Arabic Supplement
  [0x08a0, 0x08ff], // Arabic Extended-A
  [0xfb50, 0xfdff], // Arabic Presentation Forms-A
  [0xfe70, 0xfeff], // Arabic Presentation Forms-B
];

const THRESHOLD = 0.4; // 40% of non-space characters must be in the range

/**
 * Count how many characters in the text fall within the given Unicode ranges.
 */
function countInRanges(text: string, ranges: number[][]): number {
  let count = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    if (code === undefined) continue;
    for (const range of ranges) {
      const start = range[0];
      const end = range[1];
      if (start !== undefined && end !== undefined && code >= start && code <= end) {
        count++;
        break;
      }
    }
  }
  return count;
}

/**
 * Check if `text` has at least `threshold` fraction of characters in `ranges`.
 */
function exceedsThreshold(text: string, ranges: number[][], threshold: number): boolean {
  const totalChars = text.length;
  if (totalChars === 0) return false;
  const inRange = countInRanges(text, ranges);
  return inRange / totalChars >= threshold;
}

/**
 * Returns `true` if the article should be kept (is written in a Latin-based
 * language like EN or ES). Returns `false` if it appears to be CJK, Cyrillic,
 * Arabic, or another non-Latin script at or above the 40% threshold.
 *
 * The check runs on title + content concatenated to have enough text for
 * reliable character analysis.
 */
export function isAllowedLanguage(title: string, content: string): boolean {
  const combined = `${title} ${content}`.trim();
  if (combined.length === 0) return true; // empty → allow (will be filtered elsewhere)

  if (exceedsThreshold(combined, CJK_RANGES, THRESHOLD)) return false;
  if (exceedsThreshold(combined, CYRILLIC_RANGES, THRESHOLD)) return false;
  if (exceedsThreshold(combined, ARABIC_RANGES, THRESHOLD)) return false;

  return true;
}
