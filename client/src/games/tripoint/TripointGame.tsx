import { useState } from "react";
import { shuffle } from "../../helper/shuffle";
import { useMessages } from "../../i18n/useMessages";
import PlaceGame from "../common/PlaceGame";
import type { GameComponentProps } from "../types";
import TripointMapWrapper from "./TripointMapWrapper";
import { tripointHintText, type TripointModel, type TripointRoundData } from "./model";

export default function TripointGame(props: GameComponentProps<TripointModel>): React.JSX.Element {
  const m = useMessages();
  // Hints reveal country outlines in this order. It is picked once per round and never changes.
  const [data] = useState<TripointRoundData>(() => ({
    ...props.data,
    hintOrder: shuffle(props.data.countries.map((country) => country.name)),
    outlineFound: props.round.difficulty === "EASY",
  }));

  return (
    <PlaceGame
      kind="countries"
      game={{ ...props, data }}
      MapComponent={TripointMapWrapper}
      answers={props.data.countries}
      prompt={m.games.prompts.TRIPOINT(props.answerCount)}
      hints={{
        description: m.games.hintDescriptions.TRIPOINT,
        text: (index, foundAtHint) => tripointHintText(data.hintOrder, index, foundAtHint, m),
      }}
    />
  );
}
