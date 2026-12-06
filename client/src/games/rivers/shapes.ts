import { defineGame } from "../types";
import { makeRiverGame } from "./RiverGame";
import RiverShapesMapWrapper from "./RiverShapesMapWrapper";
import { continentHint, countryCountHint, mainCountryHint, firstLetterHint, textHints } from "./riverHints";
import { RiverShapesIcon } from "../../ui/icons";

export default defineGame({
  type: "RIVERS_BY_SHAPE",
  description: "Name a river from its shape alone.",
  Icon: RiverShapesIcon,
  extraDifficult: true,
  hasClues: true,
  Component: makeRiverGame({
    MapComponent: RiverShapesMapWrapper,
    prompt: "Which river is this?",
    blankMap: true,
    hints: (river, continentShown) =>
      textHints(river, continentShown ? countryCountHint : continentHint, mainCountryHint, firstLetterHint),
  }),
  answers: (round) => [round.river],
});
