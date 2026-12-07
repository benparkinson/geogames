import { type HintBuilder, firstLetter } from "../common/hints";
import type { CountryOutline, CountryShape } from "../countries/model";

/** Every country's first letter, in name order: "“B” and “N”", or "“B”, “L” and “N”". */
export const firstLettersHint: HintBuilder<{ countries: CountryShape[] }> = ({ countries }) => {
  const letters = countries.map((country) => firstLetter(country.name)?.letter);
  if (letters.length < 2 || letters.some((letter) => !letter)) return null;
  const quoted = letters.map((letter) => `“${letter}”`);
  return `Their names start with ${quoted.slice(0, -1).join(", ")} and ${quoted[quoted.length - 1]}`;
};

/** The coastlines drawn on the map. Says how many there are, as a landlocked country has none to draw. */
export const coastlinesHint: HintBuilder<{ countries: CountryShape[] }> = ({ countries }) => {
  const coasts = countries.filter((country) => country.coastKm > 0).length;
  if (coasts === 0) return "Neither country has a coastline";
  if (coasts === 1) return "Only one of them has a coastline: it is on the map";
  return "Both coastlines are on the map";
};

/** The pair's other land borders on the map, or that there are none: then there is nothing to draw. */
export const otherBordersHint: HintBuilder<{ countries: CountryShape[] }> = ({ countries }) => {
  const pair = new Set(countries.map((country) => country.name));
  const others = countries.some((country) => country.neighbours.some((neighbour) => !pair.has(neighbour.name)));
  return others
    ? "The rest of both countries' land borders are on the map"
    : "Neither country has any other land border";
};

/** `mapText` when there are surrounding countries to draw, else `emptyText`, which says why none appear. */
export function surroundingsHint(mapText: string, emptyText: string): HintBuilder<{ neighbours: CountryOutline[] }> {
  return ({ neighbours }) => (neighbours.length > 0 ? mapText : emptyText);
}
