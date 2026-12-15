import { defineGame } from "../types";
import { makeRiverGame } from "./RiverGame";
import RiverCountriesMapWrapper from "./RiverCountriesMapWrapper";
import { hintsFrom, mapHint } from "../common/hints";
import { firstLetterHint, mainCountryHint } from "./riverHints";
import { FollowTheRiverIcon } from "../../ui/icons";

export default defineGame({
  type: "RIVERS_BY_COUNTRIES",
  Icon: FollowTheRiverIcon,
  hasClues: true,
  Component: makeRiverGame({
    MapComponent: RiverCountriesMapWrapper,
    prompt: (m, { countries }) => m.games.prompts.RIVERS_BY_COUNTRIES(countries.length),
    blankMap: true,
    hints: (river, _continentShown, m) =>
      hintsFrom(
        m.games.hintDescriptions.RIVERS_BY_COUNTRIES,
        river,
        mapHint(m.hints.riverEndsOnMap),
        mainCountryHint,
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.river],
});
