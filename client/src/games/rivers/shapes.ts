import { defineGame } from "../types";
import { makeRiverGame } from "./RiverGame";
import RiverShapesMapWrapper from "./RiverShapesMapWrapper";
import { continentHint, countryCountHint, mainCountryHint, firstLetterHint, textHintsIn } from "./riverHints";
import { RiverShapesIcon } from "../../ui/icons";

export default defineGame({
  type: "RIVERS_BY_SHAPE",
  Icon: RiverShapesIcon,
  extraDifficult: true,
  hasClues: true,
  Component: makeRiverGame({
    MapComponent: RiverShapesMapWrapper,
    prompt: (m) => m.games.prompts.RIVERS_BY_SHAPE,
    blankMap: true,
    hints: (river, continentShown, m) =>
      textHintsIn(m, river, continentShown ? countryCountHint : continentHint, mainCountryHint, firstLetterHint),
  }),
  answers: (round) => [round.river],
});
