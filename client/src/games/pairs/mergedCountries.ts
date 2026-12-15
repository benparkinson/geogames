import { defineGame } from "../types";
import MergedCountriesMapWrapper from "./MergedCountriesMapWrapper";
import { makePairGame } from "./PairGame";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLettersHint, surroundingsHint } from "./pairHints";
import type { CountryPairRound } from "./model";
import { MergedCountriesIcon } from "../../ui/icons";

export default defineGame<CountryPairRound>({
  type: "MERGED_COUNTRIES",
  Icon: MergedCountriesIcon,
  hasClues: true,
  Component: makePairGame<CountryPairRound>({
    MapComponent: MergedCountriesMapWrapper,
    prompt: (m) => m.games.prompts.MERGED_COUNTRIES,
    // The first two hints change the map and say so, or say why there is nothing to draw.
    hints: (round, m) =>
      hintsFrom(
        m.games.hintDescriptions.MERGED_COUNTRIES,
        round,
        surroundingsHint(m.hints.surroundingsOnMap, m.hints.pairNoOtherBorder),
        mapHint(m.hints.pairBorderOnMap),
        firstLettersHint,
      ),
  }),
  answers: (round) => round.countries,
});
