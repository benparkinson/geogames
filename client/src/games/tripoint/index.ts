import { defineGame } from "../types";
import TripointGame from "./TripointGame";
import { TripointIcon } from "../../ui/icons";

export default defineGame({
  type: "TRIPOINT",
  Icon: TripointIcon,
  Component: TripointGame,
  hasClues: true,
  answers: (tripoint) => tripoint.countries,
});
