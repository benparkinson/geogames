import {
  cluesDescription,
  firstLetterHint as firstLetter,
  hintsFrom,
  type HintConfig,
  nameLengthHint as nameLength,
  revealsName,
} from "../common/hints";
import type { Lake } from "./model";

export const continentHint = (lake: Lake): string => `Continent: ${lake.continent}`;

/** How many countries the lake's shore touches. */
export const countryCountHint = (lake: Lake): string | null => {
  const count = lake.countries.length;
  if (count === 0) {
    return null;
  }
  return count === 1 ? "Lies in one country" : `Its shore touches ${count} countries`;
};

/**
 * The country with the longest shoreline (`countries` is sorted longest first), or that it lies in one country. Says
 * how long the name is instead when the country's name is part of the lake's (Lake Nicaragua).
 */
export const mainCountryHint = (lake: Lake): string | null => {
  const [main] = lake.countries;
  if (!main) {
    return null;
  }
  if (revealsName(main, [lake.name, ...lake.additionalNames])) {
    return nameLength(lake.name);
  }
  return lake.countries.length === 1 ? `Lies entirely in ${main}` : `Its longest shoreline is in ${main}`;
};

export const firstLetterHint = (lake: Lake): string | null => firstLetter(lake.name);

/**
 * The three hints of the lake game, revealed in order. When the round already shows the continent (Easy), the number
 * of countries takes the continent's place.
 */
export function lakeHints(lake: Lake, continentShown = false): HintConfig {
  const builders = [continentShown ? countryCountHint : continentHint, mainCountryHint, firstLetterHint];
  return hintsFrom(cluesDescription(builders.length), lake, ...builders);
}
