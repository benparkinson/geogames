import { defineGame } from "../types";
import MergedCountriesTrioMapWrapper from "./MergedCountriesTrioMapWrapper";
import { makePairGame } from "./PairGame";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLettersHint, surroundingsHint } from "./pairHints";
import type { CountryTrioRound } from "./model";
import { MergedCountriesTrioIcon } from "../../ui/icons";

export default defineGame<CountryTrioRound>({
  type: "MERGED_COUNTRIES_TRIO",
  Icon: MergedCountriesTrioIcon,
  hasClues: true,
  extraDifficult: true,
  Component: makePairGame<CountryTrioRound>({
    MapComponent: MergedCountriesTrioMapWrapper,
    prompt: (m) => m.games.prompts.MERGED_COUNTRIES_TRIO,
    // The first two hints change the map and say so, or say why there is nothing to draw.
    hints: (round, m) =>
      hintsFrom(
        m.games.hintDescriptions.MERGED_COUNTRIES_TRIO,
        round,
        surroundingsHint(m.hints.surroundingsOnMap, m.hints.trioNoOtherBorder),
        mapHint(m.hints.trioBordersOnMap),
        firstLettersHint,
      ),
  }),
  answers: (round) => round.countries,
});
