import { en } from "../../i18n/messages/en";
import { placeLabel, placeTranslations } from "../../i18n/placeLabels";
import { continentName } from "../../i18n/continents";
import type { Messages } from "../../i18n/useMessages";
import {
  cluesDescription,
  firstLetterHint as firstLetter,
  type HintBuilder,
  hintsFrom,
  type HintConfig,
  nameLengthHint as nameLength,
  revealsName,
} from "../common/hints";
import type { River } from "./model";

export const continentHint: HintBuilder<River> = (river, m = en) =>
  m.hints.continent(continentName(river.continent, m));

/** How many countries the river flows through. */
export const countryCountHint: HintBuilder<River> = (river, m = en) => {
  const count = river.countries.length;
  if (count === 0) {
    return null;
  }
  return count === 1 ? m.hints.riverOneCountry : m.hints.riverCountries(count);
};

/**
 * The country with the longest stretch of the river (`countries` is sorted longest first), or that it has only one.
 * Says how long the name is instead when the country's name is part of the river's (the Congo).
 */
export const mainCountryHint: HintBuilder<River> = (river, m = en) => {
  const [main] = river.countries;
  if (!main) {
    return null;
  }
  if (revealsName(placeLabel(main), [river.name, ...river.additionalNames, ...placeTranslations(river.name)])) {
    return nameLength(river.name, m);
  }
  return river.countries.length === 1
    ? m.hints.riverOnly(placeLabel(main))
    : m.hints.riverLongestStretch(placeLabel(main));
};

export const firstLetterHint: HintBuilder<River> = (river, m = en) => firstLetter(river.name, m);

/** One hint per builder, revealed in order. */
export function textHintsIn(messages: Messages, river: River, ...builders: HintBuilder<River>[]): HintConfig {
  return hintsFrom(cluesDescription(builders.length, messages), river, ...builders);
}

/** `textHintsIn` in English. */
export function textHints(river: River, ...builders: HintBuilder<River>[]): HintConfig {
  return textHintsIn(en, river, ...builders);
}
