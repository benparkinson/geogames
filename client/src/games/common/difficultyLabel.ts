import type { Difficulty } from "../../api/types";
import { en } from "../../i18n/messages/en";
import type { Messages } from "../../i18n/useMessages";

/** What a game says about its difficulty: nothing for Normal. */
export function difficultyLabel(difficulty: Difficulty, m: Messages = en): string[] {
  return { EASY: [m.difficulty.easy], NORMAL: [], HARD: [m.difficulty.hardMode] }[difficulty];
}
