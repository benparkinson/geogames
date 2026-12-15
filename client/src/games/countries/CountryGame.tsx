import type { ComponentType } from "react";
import PlaceGame from "../common/PlaceGame";
import type { HintConfig } from "../common/hints";
import type { MapProps } from "../../map/MapProps";
import type { Messages } from "../../i18n/useMessages";
import { useMessages } from "../../i18n/useMessages";
import type { GameComponentProps } from "../types";
import type { HasCountry } from "./model";

/** What differs between the games that ask for one country; everything else is shared. */
export interface CountryVariant<T extends HasCountry> {
  MapComponent: ComponentType<MapProps<T>>;
  prompt: (messages: Messages) => string;
  hints: (round: T, messages: Messages) => HintConfig;
}

/**
 * Builds the game component for one variant of a game whose answer is a country: the country-shape
 * games, City Map and Waterways. The round data is anything with a `country`.
 */
export function makeCountryGame<T extends HasCountry>(variant: CountryVariant<T>) {
  function CountryGame(game: GameComponentProps<T>): React.JSX.Element {
    const { country } = game.data;
    const m = useMessages();
    return (
      <PlaceGame
        kind="countries"
        game={game}
        MapComponent={variant.MapComponent}
        answers={[{ name: country.name, additionalNames: country.additionalNames }]}
        blankMap
        prompt={variant.prompt(m)}
        hints={variant.hints(game.data, m)}
      />
    );
  }
  return CountryGame;
}
