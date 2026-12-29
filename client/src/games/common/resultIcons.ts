import { FoundIcon, IconComponent, OutOfLivesIcon, RevealIcon } from "../../ui/icons";
import type { RoundResultKind } from "./roundView";

/** The icon for how a finished round ended, so every view that shows it matches. Its words are `round.progress`. */
export const RESULT_ICONS: Record<RoundResultKind, IconComponent> = {
  correct: FoundIcon,
  revealed: RevealIcon,
  outOfGuesses: OutOfLivesIcon,
};
