import { en } from "../../i18n/messages/en";
import { placeLabel, placeTranslations, translatedName } from "../../i18n/placeLabels";
import type { PlaceTranslations } from "../../api/placeNames";
import type { Messages } from "../../i18n/useMessages";
import { firstLetterHint as firstLetter, nameLengthHint as nameLength, revealsName } from "../common/hints";
import type { City, HasCountry } from "./model";

/** The longest river's name, and what other languages call the named rivers. */
type RiverNames = { longestRiver: string | null; nameTranslations?: Record<string, PlaceTranslations> };

/** A hint builder for a round with a country: the other rounds' builders only need what they use. */
export type HintBuilder<T extends HasCountry = HasCountry> = (round: T, messages?: Messages) => string | null;

/**
 * Names the neighbour with the longest border (neighbours are sorted longest first). It prefers a mainland neighbour,
 * since the map shows the mainland, and falls back to the first of any kind: the United Kingdom's one land border is
 * Northern Ireland's.
 */
export const longestBorderHint: HintBuilder = ({ country }, m = en) => {
  const longest = country.neighbours.find((n) => n.mainland) ?? country.neighbours[0];
  return longest ? m.hints.longestBorder(placeLabel(longest.name)) : null;
};

export const firstLetterHint: HintBuilder = ({ country }, m = en) => firstLetter(country.name, m);

/** How long the country's name is, in letters and words. */
export const nameLengthHint: HintBuilder = ({ country }, m = en) => nameLength(country.name, m);

/** Says the coastline is on the map, or, for a landlocked country, that it has none, which is itself a clue. */
export const coastHint: HintBuilder = ({ country }, m = en) =>
  country.coastKm > 0 ? m.hints.coastOnMap : m.hints.noCoast;

/** The country's longest river, or null when it has none or its name would give the country away (the Niger). */
export function namedLongestRiver(round: HasCountry & RiverNames): string | null {
  const { longestRiver, country } = round;
  const names = [country.name, ...country.additionalNames, ...placeTranslations(country.name)];
  return longestRiver && !revealsName(translatedName(longestRiver, round.nameTranslations), names)
    ? longestRiver
    : null;
}

/**
 * Names the country's longest river. The name helps even when the player doesn't know the river, because its language
 * narrows the answer down. Falls back to the length of the country's name when it has no named river or the river's
 * name shows the country's.
 */
export const longestRiverHint: HintBuilder<HasCountry & RiverNames> = (round, m = en) => {
  const river = namedLongestRiver(round);
  return river ? m.hints.longestRiver(translatedName(river, round.nameTranslations)) : nameLengthHint(round, m);
};

/**
 * Names one of the country's large cities, whose language narrows the answer down. It skips the largest, whose dot
 * the player can already pick out, and every capital, since knowing a capital usually means knowing the country.
 * It also skips a city whose name would give the country away (Santiago de Cuba), and falls back to the length of the
 * country's name when no city is left.
 */
export const largeCityHint: HintBuilder<HasCountry & { cities: City[] }> = (round, m = en) => {
  const { country, cities } = round;
  const names = [country.name, ...country.additionalNames, ...placeTranslations(country.name)];
  const city = [...cities]
    .sort((a, b) => b.population - a.population)
    .slice(1)
    .find(({ name, capital }) => !capital && !revealsName(name, names));
  return city ? m.hints.largeCity(city.name) : nameLengthHint(round, m);
};
