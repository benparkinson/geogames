import { defineGame } from "../types";
import { makeCountryGame } from "./CountryGame";
import type { CountryShapeRound } from "./model";
import LandBordersMapWrapper from "./LandBordersMapWrapper";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLetterHint } from "./countryHints";
import { LandBordersIcon } from "../../ui/icons";

export default defineGame({
  type: "COUNTRIES_BY_LAND_BORDERS",
  Icon: LandBordersIcon,
  hasClues: true,
  Component: makeCountryGame<CountryShapeRound>({
    MapComponent: LandBordersMapWrapper,
    prompt: (m) => m.games.prompts.COUNTRIES_BY_LAND_BORDERS,
    // The first two hints change the map; they only say so.
    hints: (round, m) =>
      hintsFrom(
        m.games.hintDescriptions.COUNTRIES_BY_LAND_BORDERS,
        round,
        mapHint((m) => m.hints.coastOnMap),
        mapHint((m) => m.hints.neighboursOnMap),
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.country],
});
