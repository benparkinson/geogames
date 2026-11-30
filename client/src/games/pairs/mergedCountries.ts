import { defineGame } from "../types";
import MergedCountriesMapWrapper from "./MergedCountriesMapWrapper";
import { makePairGame } from "./PairGame";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLettersHint } from "./pairHints";
import type { CountryPairRound } from "./model";
import { MergedCountriesIcon } from "../../ui/icons";

export default defineGame<CountryPairRound>({
  type: "MERGED_COUNTRIES",
  description: "Name the two neighbouring countries merged into one shape.",
  Icon: MergedCountriesIcon,
  hasClues: true,
  Component: makePairGame<CountryPairRound>({
    MapComponent: MergedCountriesMapWrapper,
    prompt: "Which two neighbouring countries make this shape?",
    // The first two hints change the map; they only say so.
    hints: (round) =>
      hintsFrom(
        "Shows the countries around them, then the hidden border, then their first letters",
        round,
        mapHint("The surrounding countries are on the map"),
        mapHint("The border between them is on the map"),
        firstLettersHint,
      ),
  }),
  answers: (round) => round.countries,
});
