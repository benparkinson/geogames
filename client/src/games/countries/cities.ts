import { defineGame } from "../types";
import { makeCountryGame } from "./CountryGame";
import type { CountryCitiesRound } from "./model";
import CountryCitiesMapWrapper from "./CountryCitiesMapWrapper";
import { hintsFrom } from "../common/hints";
import { coastHint, firstLetterHint, largeCityHint } from "./countryHints";
import { CitiesIcon } from "../../ui/icons";

export default defineGame({
  type: "COUNTRIES_BY_CITIES",
  Icon: CitiesIcon,
  hasClues: true,
  Component: makeCountryGame<CountryCitiesRound>({
    MapComponent: CountryCitiesMapWrapper,
    prompt: (m) => m.games.prompts.COUNTRIES_BY_CITIES,
    // The first hint changes the map when there is a coast; it only says so.
    hints: (round, m) =>
      hintsFrom(m.games.hintDescriptions.COUNTRIES_BY_CITIES, round, coastHint, largeCityHint, firstLetterHint),
  }),
  answers: (round) => [round.country],
});
