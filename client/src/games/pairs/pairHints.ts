import { type HintBuilder, firstLetter } from "../common/hints";
import type { CountryShape } from "../countries/model";

/** Every country's first letter, in name order: "“B” and “N”", or "“B”, “L” and “N”". */
export const firstLettersHint: HintBuilder<{ countries: CountryShape[] }> = ({ countries }) => {
  const letters = countries.map((country) => firstLetter(country.name)?.letter);
  if (letters.length < 2 || letters.some((letter) => !letter)) return null;
  const quoted = letters.map((letter) => `“${letter}”`);
  return `Their names start with ${quoted.slice(0, -1).join(", ")} and ${quoted[quoted.length - 1]}`;
};
