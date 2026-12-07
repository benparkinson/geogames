import { defineGame } from "../types";
import BorderShapesMapWrapper from "./BorderShapesMapWrapper";
import { makePairGame } from "./PairGame";
import { hintsFrom } from "../common/hints";
import { coastlinesHint, firstLettersHint, otherBordersHint } from "./pairHints";
import type { CountryPairRound } from "./model";
import { BorderShapeIcon } from "../../ui/icons";

export default defineGame<CountryPairRound>({
  type: "BORDERS_BY_SHAPE",
  description: "Name the two countries a border separates, from its shape alone.",
  Icon: BorderShapeIcon,
  hasClues: true,
  extraDifficult: true,
  Component: makePairGame<CountryPairRound>({
    MapComponent: BorderShapesMapWrapper,
    prompt: "Which two countries does this border separate?",
    // The first two hints change the map and say so, or say why there is nothing to draw.
    hints: (round) =>
      hintsFrom(
        "Shows the rest of their land borders, then their coastlines, then their first letters",
        round,
        otherBordersHint,
        coastlinesHint,
        firstLettersHint,
      ),
  }),
  answers: (round) => round.countries,
});
