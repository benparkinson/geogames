import { defineGame } from "../types";
import { makeCountryGame } from "./CountryGame";
import type { CountryRiversRound } from "./model";
import CountryRiversMapWrapper from "./CountryRiversMapWrapper";
import { hintsFrom } from "../common/hints";
import { coastHint, firstLetterHint, longestRiverHint, namedLongestRiver } from "./countryHints";
import { WaterwaysIcon } from "../../ui/icons";

export default defineGame({
  type: "COUNTRIES_BY_RIVERS",
  description: "Name a country from its rivers and lakes.",
  Icon: WaterwaysIcon,
  hasClues: true,
  Component: makeCountryGame<CountryRiversRound>({
    MapComponent: CountryRiversMapWrapper,
    prompt: "Which country has these rivers?",
    // The second hint changes the map; it only says so.
    hints: (round) =>
      hintsFrom(
        namedLongestRiver(round)
          ? "Names its longest river, then shows its coastline, then its first letter"
          : "Shows how long its name is, then its coastline, then its first letter",
        round,
        longestRiverHint,
        coastHint,
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.country],
});
