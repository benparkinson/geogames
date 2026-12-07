import { defineGame } from "../types";
import TripointGame from "./TripointGame";
import { TripointIcon } from "../../ui/icons";

export default defineGame({
  type: "TRIPOINT",
  description: "Name the three countries that meet at a point.",
  easyDescription: "Each country you name is outlined on the map, and 3 wrong guesses cost nothing.",
  Icon: TripointIcon,
  Component: TripointGame,
  hasClues: true,
  answers: (tripoint) => tripoint.countries,
});
