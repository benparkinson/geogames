import type { ComponentType } from "react";
import PlaceGame from "../common/PlaceGame";
import type { HintConfig } from "../common/hints";
import type { MapProps } from "../../map/MapProps";
import type { Messages } from "../../i18n/useMessages";
import { useMessages } from "../../i18n/useMessages";
import type { GameComponentProps } from "../types";
import type { CountryShape } from "../countries/model";

/** What differs between the pair games; everything else is shared. */
export interface PairVariant<R extends { countries: CountryShape[] }> {
  MapComponent: ComponentType<MapProps<R>>;
  prompt: (messages: Messages) => string;
  /** What the marks on the map are, built from the round. */
  hints: (round: R, messages: Messages) => HintConfig;
}

/** Builds the game component for one pair variant, or the trio. The player names every country. */
export function makePairGame<R extends { countries: CountryShape[] }>(variant: PairVariant<R>) {
  function PairGame(game: GameComponentProps<R>): React.JSX.Element {
    const m = useMessages();
    return (
      <PlaceGame
        kind="countries"
        game={game}
        MapComponent={variant.MapComponent}
        answers={game.data.countries.map((country) => ({
          name: country.name,
          additionalNames: country.additionalNames,
        }))}
        blankMap
        prompt={variant.prompt(m)}
        hints={variant.hints(game.data, m)}
      />
    );
  }
  return PairGame;
}
