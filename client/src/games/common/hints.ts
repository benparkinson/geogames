import { normaliseString } from "../../helper/stringHelper";
import { en } from "../../i18n/messages/en";
import { placeLabel } from "../../i18n/placeLabels";
import type { Messages } from "../../i18n/useMessages";

/** What a game's hints say. How many there are comes from the backend: `round.hintCount`. */
export interface HintConfig {
  description: string;
  /**
   * Text to show for the hint at this index. Leave it out for hints that only change the map.
   * `foundAtHint[i]` is what the player had found when hint `i` was taken, for a hint that depends on it.
   */
  text?: (hintIndex: number, foundAtHint: string[][], messages?: Messages) => string | null;
}

/**
 * Words that say what kind of place a name is rather than which one, so a first-letter hint
 * skips them: "Lake Victoria" starts with "V", not "L". Includes other languages ("Rio Grande")
 * and the linking words that follow them ("Sea of Galilee").
 */
const GENERIC_WORDS = new Set([
  "lake",
  "lago",
  "lac",
  "loch",
  "lough",
  "river",
  "rio",
  "río",
  "sea",
  "of",
  "the",
  "de",
  "del",
]);

/**
 * The text of a hint that gives the first letter of a name, or null for a blank name. Leading
 * generic words ("Lake", "Rio") are skipped but never named: "Rio Negro" could give the answer away.
 */
export function firstLetterHint(name: string, m: Messages = en): string | null {
  const first = firstLetter(placeLabel(name));
  if (!first) {
    return null;
  }
  return first.prefix ? m.hints.startsWithSkipping(first.letter) : m.hints.startsWith(first.letter);
}

function significantWords(text: string): string[] {
  return text
    .split(/[\s-]+/)
    .filter((word) => word && !GENERIC_WORDS.has(word.toLowerCase()))
    .map(normaliseString)
    .filter((word) => word.length >= 3);
}

/**
 * Whether a hint that says `text` (the name of a place) would show a word of the answer's name. `names` is the
 * answer's name and its aliases. Generic words ("Lake", "of") and words under 3 letters are ignored, and Niger and
 * Nigeria count as the same word (a shared start of up to 5 letters, in words of at least 4).
 */
export function revealsName(text: string, names: string[]): boolean {
  const answerWords = names.flatMap(significantWords);
  return significantWords(text).some((word) =>
    answerWords.some((other) => {
      const shorter = Math.min(word.length, other.length);
      const share = Math.min(5, shorter);
      return shorter >= 4 && word.slice(0, share) === other.slice(0, share);
    }),
  );
}

/**
 * The upper-cased first letter of a name and the generic leading words skipped to reach it ("" when
 * none were), or null for a blank name.
 */
export function firstLetter(name: string): { letter: string; prefix: string } | null {
  const words = name.trim().split(/\s+/).filter(Boolean);
  let skipped = 0;
  while (skipped < words.length - 1 && GENERIC_WORDS.has(words[skipped].toLowerCase())) {
    skipped++;
  }
  const letter = (words[skipped] ?? "").charAt(0).toUpperCase();
  return letter ? { letter, prefix: words.slice(0, skipped).join(" ") } : null;
}

/**
 * The text of a hint that says how long a name is: "Its name has 4 letters", or "Its name has 2 words: 5 and 5
 * letters". Counts letters only and splits words on whitespace and hyphens, so "Guinea-Bissau" is two words. Null for
 * a name with no letters.
 */
export function nameLengthHint(name: string, m: Messages = en): string | null {
  const lengths = placeLabel(name)
    .split(/[\s-]+/)
    .map((word) => word.match(/\p{L}/gu)?.length ?? 0)
    .filter((n) => n > 0);
  if (lengths.length === 0) {
    return null;
  }
  if (lengths.length === 1) {
    return m.hints.nameOneWord(lengths[0]);
  }
  return m.hints.nameWords(lengths.length, m.common.list(lengths.map(String)));
}

/** Builds the text of one hint. Returns null when there is nothing to say. */
export type HintBuilder<T> = (round: T, messages?: Messages) => string | null;

/** One hint per builder, revealed in order. */
export function hintsFrom<T>(description: string, round: T, ...builders: HintBuilder<T>[]): HintConfig {
  return { description, text: (index, _found, m = en) => builders[index]?.(round, m) ?? null };
}

/** A hint whose text is always the same, for hints that change the map. */
export function mapHint<T>(text: string | ((messages: Messages) => string)): HintBuilder<T> {
  return (_round, m = en) => (typeof text === "string" ? text : text(m));
}

export function cluesDescription(count: number, m: Messages = en): string {
  return m.hints.clues(count);
}
