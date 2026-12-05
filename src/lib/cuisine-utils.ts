import {
  CUISINE_MAX_LENGTH,
  MASTER_CUISINES,
  MAX_QUICK_ADD_PILLS,
  POPULAR_CUISINES,
  type CuisineOption,
} from '../constants/cuisines';

const MASTER_BY_LOWER = new Map<string, string>(
  MASTER_CUISINES.map((item) => [item.label.toLowerCase(), item.label])
);

/** Trim surrounding spaces and collapse internal whitespace runs to single spaces. */
export function collapseWhitespace(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/** Title-case a cuisine string while preserving connectors/symbols like `&`. */
export function toTitleCase(input: string): string {
  const cleaned = collapseWhitespace(input);
  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((word) => {
      const firstLetterIdx = word.search(/[a-zA-Z]/);
      if (firstLetterIdx === -1) return word;
      return (
        word.slice(0, firstLetterIdx) +
        word.charAt(firstLetterIdx).toUpperCase() +
        word.slice(firstLetterIdx + 1).toLowerCase()
      );
    })
    .join(' ');
}

/** Returns true when a cuisine matches one of the standard master cuisines (case-insensitive). */
export function isStandard(cuisine: string): boolean {
  const cleaned = collapseWhitespace(cuisine);
  if (!cleaned) return false;
  return MASTER_BY_LOWER.has(cleaned.toLowerCase());
}

/**
 * Canonicalize user input:
 * 1. Match standard master cuisines case-insensitively.
 * 2. Match already-selected items case-insensitively to preserve existing casing and prevent duplicates.
 * 3. Title-case any new custom cuisine.
 */
export function normalize(input: string, existing: readonly string[] = []): string {
  const cleaned = collapseWhitespace(input);
  if (!cleaned) return '';

  const lower = cleaned.toLowerCase();
  const masterMatch = MASTER_BY_LOWER.get(lower);
  if (masterMatch) return masterMatch;

  const existingMatch = existing.find((item) => collapseWhitespace(item).toLowerCase() === lower);
  if (existingMatch) return collapseWhitespace(existingMatch);

  return toTitleCase(cleaned);
}

/** Dedupe items case-insensitively while preserving first-seen order and dropping empty entries. */
export function dedupe(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of items) {
    const cleaned = collapseWhitespace(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

/** Convert backend cuisine payload (string[] or legacy comma-separated string) to a clean string[]. */
export function parseCuisinesFromApi(
  raw: readonly string[] | string | null | undefined
): string[] {
  if (!raw) return [];
  const items: readonly string[] = typeof raw === 'string' ? raw.split(',') : raw;
  return dedupe(
    items.map((item) => {
      const cleaned = collapseWhitespace(item);
      if (!cleaned) return '';
      const masterMatch = MASTER_BY_LOWER.get(cleaned.toLowerCase());
      return masterMatch ?? cleaned;
    })
  );
}

/** Split comma-separated pasted text into trimmed, length-capped candidate strings. */
export function splitPastedCuisines(text: string): string[] {
  return text
    .split(',')
    .map((part) => collapseWhitespace(part).slice(0, CUISINE_MAX_LENGTH).trim())
    .filter(Boolean);
}

/** Filter master cuisines case-insensitively, ranking prefix matches before substring matches. */
export function filterMasterCuisines(
  query: string,
  cuisines: readonly CuisineOption[] = MASTER_CUISINES
): CuisineOption[] {
  const cleaned = collapseWhitespace(query).toLowerCase();
  if (!cleaned) return [...cuisines];

  const prefixMatches: CuisineOption[] = [];
  const containsMatches: CuisineOption[] = [];

  for (const item of cuisines) {
    const lowerLabel = item.label.toLowerCase();
    if (lowerLabel.startsWith(cleaned)) {
      prefixMatches.push(item);
    } else if (lowerLabel.includes(cleaned)) {
      containsMatches.push(item);
    }
  }

  return [...prefixMatches, ...containsMatches];
}

/** Show custom-add row only for non-empty queries that match neither a master item nor a selected item. */
export function shouldShowCustomAdd(query: string, selected: readonly string[]): boolean {
  const cleaned = collapseWhitespace(query);
  if (!cleaned || cleaned.length > CUISINE_MAX_LENGTH) return false;

  const lower = cleaned.toLowerCase();
  if (MASTER_BY_LOWER.has(lower)) return false;

  return !selected.some((item) => collapseWhitespace(item).toLowerCase() === lower);
}

/** Return up to `limit` popular cuisines that are not yet selected, backfilling automatically. */
export function getQuickAddCuisines(
  selected: readonly string[],
  limit: number = MAX_QUICK_ADD_PILLS
): string[] {
  const selectedLower = new Set(selected.map((item) => collapseWhitespace(item).toLowerCase()));
  const result: string[] = [];

  for (const item of POPULAR_CUISINES) {
    if (selectedLower.has(item.label.toLowerCase())) continue;
    result.push(item.label);
    if (result.length >= limit) break;
  }

  return result;
}
