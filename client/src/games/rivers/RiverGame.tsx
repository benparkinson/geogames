import type { ComponentType } from "react";
import PlaceGame from "../common/PlaceGame";
import type { HintConfig } from "../common/hints";
import type { MapProps } from "../../map/MapProps";
import type { Messages } from "../../i18n/useMessages";
import { useMessages } from "../../i18n/useMessages";
import type { GameComponentProps } from "../types";
import type { River, RiverRound } from "./model";

/** What differs between the river games; everything else is shared. */
export interface RiverVariant {
  MapComponent: ComponentType<MapProps<RiverRound>>;
  /** The question; a function when it depends on the round. */
  prompt: string | ((messages: Messages, round: RiverRound) => string);
  /** Show a grey map instead of the real one while playing. */
  blankMap?: boolean;
  /**
   * The hints. `continentShown` is true when the round shows the continent from the start (Easy), so a hint that
   * repeats it is replaced by another rather than dropped.
   */
  hints: (river: River, continentShown: boolean, messages: Messages) => HintConfig;
}

/** Builds the game component for one river variant. */
export function makeRiverGame(variant: RiverVariant) {
  function RiverGame(game: GameComponentProps<RiverRound>): React.JSX.Element {
    const m = useMessages();
    return (
      <PlaceGame
        kind="rivers"
        game={game}
        MapComponent={variant.MapComponent}
        answers={[game.data.river]}
        blankMap={variant.blankMap}
        prompt={typeof variant.prompt === "function" ? variant.prompt(m, game.data) : variant.prompt}
        hints={variant.hints(game.data.river, game.round.continents.length > 0, m)}
      />
    );
  }
  return RiverGame;
}
