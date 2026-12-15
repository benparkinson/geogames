import { defineGame } from "../types";
import BorderShapesMapWrapper from "./BorderShapesMapWrapper";
import { makePairGame } from "./PairGame";
import { hintsFrom } from "../common/hints";
import { coastlinesHint, firstLettersHint, otherBordersHint } from "./pairHints";
import type { CountryPairRound } from "./model";
import { BorderShapeIcon } from "../../ui/icons";

export default defineGame<CountryPairRound>({
  type: "BORDERS_BY_SHAPE",
  Icon: BorderShapeIcon,
  hasClues: true,
  extraDifficult: true,
  Component: makePairGame<CountryPairRound>({
    MapComponent: BorderShapesMapWrapper,
    prompt: (m) => m.games.prompts.BORDERS_BY_SHAPE,
    // The first two hints change the map and say so, or say why there is nothing to draw.
    hints: (round, m) =>
      hintsFrom(m.games.hintDescriptions.BORDERS_BY_SHAPE, round, otherBordersHint, coastlinesHint, firstLettersHint),
  }),
  answers: (round) => round.countries,
});
