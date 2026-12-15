import { en } from "../../i18n/messages/en";
import type { Messages } from "../../i18n/useMessages";
import { type HintBuilder, firstLetter } from "../common/hints";
import type { CountryOutline, CountryShape } from "../countries/model";

/** Every country's first letter, in name order: "“B” and “N”", or "“B”, “L” and “N”". */
export const firstLettersHint: HintBuilder<{ countries: CountryShape[] }> = ({ countries }, m = en) => {
  const letters = countries.map((country) => firstLetter(country.name)?.letter);
  if (letters.length < 2 || letters.some((letter) => !letter)) return null;
  return m.hints.pairLetters(m.common.list(letters.map((letter) => `“${letter}”`)));
};

/** The coastlines drawn on the map. Says how many there are, as a landlocked country has none to draw. */
export const coastlinesHint: HintBuilder<{ countries: CountryShape[] }> = ({ countries }, m = en) => {
  const coasts = countries.filter((country) => country.coastKm > 0).length;
  if (coasts === 0) return m.hints.pairNoCoast;
  if (coasts === 1) return m.hints.pairOneCoast;
  return m.hints.pairBothCoasts;
};

/** The pair's other land borders on the map, or that there are none: then there is nothing to draw. */
export const otherBordersHint: HintBuilder<{ countries: CountryShape[] }> = ({ countries }, m = en) => {
  const pair = new Set(countries.map((country) => country.name));
  const others = countries.some((country) => country.neighbours.some((neighbour) => !pair.has(neighbour.name)));
  return others ? m.hints.pairOtherBorders : m.hints.pairNoOtherBorder;
};

type Text = string | ((messages: Messages) => string);
const resolve = (text: Text, m: Messages) => (typeof text === "string" ? text : text(m));

/** `mapText` when there are surrounding countries to draw, else `emptyText`, which says why none appear. */
export function surroundingsHint(mapText: Text, emptyText: Text): HintBuilder<{ neighbours: CountryOutline[] }> {
  return ({ neighbours }, m = en) => resolve(neighbours.length > 0 ? mapText : emptyText, m);
}
