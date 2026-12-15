import { en } from "../../i18n/messages/en";
import { placeLabel, placeTranslations } from "../../i18n/placeLabels";
import { continentName } from "../../i18n/continents";
import type { Messages } from "../../i18n/useMessages";
import {
  cluesDescription,
  firstLetterHint as firstLetter,
  hintsFrom,
  type HintConfig,
  nameLengthHint as nameLength,
  revealsName,
} from "../common/hints";
import type { Lake } from "./model";

export const continentHint = (lake: Lake, m: Messages = en): string =>
  m.hints.continent(continentName(lake.continent, m));

/** How many countries the lake's shore touches. */
export const countryCountHint = (lake: Lake, m: Messages = en): string | null => {
  const count = lake.countries.length;
  if (count === 0) {
    return null;
  }
  return count === 1 ? m.hints.lakeOneCountry : m.hints.lakeCountries(count);
};

/**
 * The country with the longest shoreline (`countries` is sorted longest first), or that it lies in one country. Says
 * how long the name is instead when the country's name is part of the lake's (Lake Nicaragua).
 */
export const mainCountryHint = (lake: Lake, m: Messages = en): string | null => {
  const [main] = lake.countries;
  if (!main) {
    return null;
  }
  if (revealsName(placeLabel(main), [lake.name, ...lake.additionalNames, ...placeTranslations(lake.name)])) {
    return nameLength(lake.name, m);
  }
  return lake.countries.length === 1
    ? m.hints.lakeEntirely(placeLabel(main))
    : m.hints.lakeLongestShore(placeLabel(main));
};

export const firstLetterHint = (lake: Lake, m: Messages = en): string | null => firstLetter(lake.name, m);

/**
 * The three hints of the lake game, revealed in order. When the round already shows the continent (Easy), the number
 * of countries takes the continent's place.
 */
export function lakeHints(lake: Lake, continentShown = false, m: Messages = en): HintConfig {
  const builders = [continentShown ? countryCountHint : continentHint, mainCountryHint, firstLetterHint];
  return hintsFrom(cluesDescription(builders.length, m), lake, ...builders);
}
