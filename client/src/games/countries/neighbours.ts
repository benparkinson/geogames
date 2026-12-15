import { defineGame } from "../types";
import { makeCountryGame } from "./CountryGame";
import type { CountryShapeRound } from "./model";
import NeighboursMapWrapper from "./NeighboursMapWrapper";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLetterHint, longestBorderHint, nameLengthHint } from "./countryHints";
import { NeighboursIcon } from "../../ui/icons";

export default defineGame({
  type: "COUNTRIES_BY_NEIGHBOURS",
  Icon: NeighboursIcon,
  hasClues: true,
  Component: makeCountryGame<CountryShapeRound>({
    MapComponent: NeighboursMapWrapper,
    prompt: (m) => m.games.prompts.COUNTRIES_BY_NEIGHBOURS,
    hints: (round, m) =>
      hintsFrom(
        round.country.coastKm === 0
          ? m.games.hintDescriptions.COUNTRIES_BY_NEIGHBOURS_LANDLOCKED
          : m.games.hintDescriptions.COUNTRIES_BY_NEIGHBOURS,
        round,
        // With a coast, the first hint changes the map; it only says so.
        round.country.coastKm === 0 ? nameLengthHint : mapHint((m) => m.hints.coastOnMap),
        longestBorderHint,
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.country],
});
