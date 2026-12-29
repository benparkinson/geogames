import { defineGame } from "../types";
import { makeCountryGame } from "./CountryGame";
import type { CountryShapeRound } from "./model";
import CoastlineMapWrapper from "./CoastlineMapWrapper";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLetterHint, longestBorderHint } from "./countryHints";
import { CoastlineIcon } from "../../ui/icons";

export default defineGame({
  type: "COUNTRIES_BY_COASTLINE",
  Icon: CoastlineIcon,
  hasClues: true,
  Component: makeCountryGame<CountryShapeRound>({
    MapComponent: CoastlineMapWrapper,
    prompt: (m) => m.games.prompts.COUNTRIES_BY_COASTLINE,
    hints: (round, m) =>
      hintsFrom(
        m.games.hintDescriptions.COUNTRIES_BY_COASTLINE,
        round,
        // The first hint changes the map; it only says so.
        mapHint((m) => m.hints.landBordersOnMap),
        longestBorderHint,
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.country],
});
