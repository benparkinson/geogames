import type { PlaceKind } from "../../api/placeNames";
import { useMessages } from "../../i18n/useMessages";
import type { GameComponentProps } from "../types";
import MapGame, { type MapGameProps } from "./MapGame";
import { usePlaceClues } from "./usePlaceClues";
import { useGuessList } from "./useGuessList";

interface PlaceGameProps<T> extends Pick<
  MapGameProps<T>,
  "MapComponent" | "answers" | "prompt" | "hints" | "blankMap"
> {
  kind: PlaceKind;
  game: GameComponentProps<T>;
}

/** A map game whose answers come from one of the place lists. */
export default function PlaceGame<T>({ kind, game, ...rest }: PlaceGameProps<T>): React.JSX.Element {
  const m = useMessages();
  const { suggestions, isKnownGuess, loading } = useGuessList(kind);
  const place = m.games.places[kind];
  const clueFor = usePlaceClues(kind, game.round.hasClues);
  return (
    <MapGame
      {...rest}
      inputPlaceholder={place.placeholder}
      answerNoun={place.noun}
      data={game.data}
      round={game.round}
      answerCount={game.answerCount}
      submitAnswer={game.submitAnswer}
      suggestions={suggestions}
      isKnownGuess={isKnownGuess}
      namesLoading={loading}
      clueFor={clueFor}
    />
  );
}
