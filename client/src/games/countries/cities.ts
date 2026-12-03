import { defineGame } from "../types";
import { makeCountryGame } from "./CountryGame";
import type { CountryCitiesRound } from "./model";
import CountryCitiesMapWrapper from "./CountryCitiesMapWrapper";
import { hintsFrom } from "../common/hints";
import { coastHint, firstLetterHint, largeCityHint } from "./countryHints";
import { CitiesIcon } from "../../ui/icons";

export default defineGame({
  type: "COUNTRIES_BY_CITIES",
  description: "Name a country from where its cities are.",
  Icon: CitiesIcon,
  hasClues: true,
  Component: makeCountryGame<CountryCitiesRound>({
    MapComponent: CountryCitiesMapWrapper,
    prompt: "Which country has these cities?",
    // The first hint changes the map when there is a coast; it only says so.
    hints: (round) =>
      hintsFrom(
        "Shows its coastline, then names one of its large cities, then its first letter",
        round,
        coastHint,
        largeCityHint,
        firstLetterHint,
      ),
  }),
  answers: (round) => [round.country],
});
