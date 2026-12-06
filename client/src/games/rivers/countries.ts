import { defineGame } from "../types";
import { makeRiverGame } from "./RiverGame";
import RiverCountriesMapWrapper from "./RiverCountriesMapWrapper";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLetterHint } from "./riverHints";
import { FollowTheRiverIcon } from "../../ui/icons";

export default defineGame({
  type: "RIVERS_BY_COUNTRIES",
  description: "Name a river from the countries it flows through.",
  Icon: FollowTheRiverIcon,
  hasClues: true,
  Component: makeRiverGame({
    MapComponent: RiverCountriesMapWrapper,
    prompt: ({ countries }) =>
      `Which river flows through ${countries.length === 2 ? "both" : "all"} of these countries?`,
    blankMap: true,
    hints: (river) =>
      hintsFrom(
        "Shows where the river starts and ends, then its first letter",
        river,
        mapHint("The start and end are marked on the map"),
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.river],
});
