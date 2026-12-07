import { defineGame } from "../types";
import MergedCountriesTrioMapWrapper from "./MergedCountriesTrioMapWrapper";
import { makePairGame } from "./PairGame";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLettersHint, surroundingsHint } from "./pairHints";
import type { CountryTrioRound } from "./model";
import { MergedCountriesTrioIcon } from "../../ui/icons";

export default defineGame<CountryTrioRound>({
  type: "MERGED_COUNTRIES_TRIO",
  description: "Name the three neighbouring countries merged into one shape.",
  Icon: MergedCountriesTrioIcon,
  hasClues: true,
  extraDifficult: true,
  Component: makePairGame<CountryTrioRound>({
    MapComponent: MergedCountriesTrioMapWrapper,
    prompt: "Which three neighbouring countries make this shape?",
    // The first two hints change the map and say so, or say why there is nothing to draw.
    hints: (round) =>
      hintsFrom(
        "Shows the countries around them, then the hidden borders, then their first letters",
        round,
        surroundingsHint("The surrounding countries are on the map", "None of them has any other land border"),
        mapHint("The borders between them are on the map"),
        firstLettersHint,
      ),
  }),
  answers: (round) => round.countries,
});
