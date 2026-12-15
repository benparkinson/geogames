import { defineGame } from "../types";
import { makeCountryGame } from "./CountryGame";
import type { CountryRiversRound } from "./model";
import CountryRiversMapWrapper from "./CountryRiversMapWrapper";
import { hintsFrom } from "../common/hints";
import { coastHint, firstLetterHint, longestRiverHint, namedLongestRiver } from "./countryHints";
import { WaterwaysIcon } from "../../ui/icons";

export default defineGame({
  type: "COUNTRIES_BY_RIVERS",
  Icon: WaterwaysIcon,
  hasClues: true,
  Component: makeCountryGame<CountryRiversRound>({
    MapComponent: CountryRiversMapWrapper,
    prompt: (m) => m.games.prompts.COUNTRIES_BY_RIVERS,
    // The second hint changes the map; it only says so.
    hints: (round, m) =>
      hintsFrom(
        namedLongestRiver(round)
          ? m.games.hintDescriptions.COUNTRIES_BY_RIVERS
          : m.games.hintDescriptions.COUNTRIES_BY_RIVERS_UNNAMED,
        round,
        longestRiverHint,
        coastHint,
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.country],
});
