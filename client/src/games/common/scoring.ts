import type { Difficulty } from "../../api/types";
import { AnswerState, CORRECT_ANSWER } from "./Model";

/** The same formula as the backend's model/Scoring.java. Both tests hold the same table. */
export const ROUND_START = 20;
export const HINT_COST = 2;
export const WRONG_GUESS_COST = 1;
export const MAX_ROUND_POINTS = ROUND_START;

/** Easy's extra wrong guesses, which cost nothing and are used first. The backend's `GameType.EASY_EXTRA_GUESSES`. */
export const EASY_FREE_GUESSES = 3;

/** The wrong guesses a game of this difficulty allows for free. */
export function freeGuesses(difficulty: Difficulty): number {
  return difficulty === "EASY" ? EASY_FREE_GUESSES : 0;
}

/**
 * The points a round earns, out of 20. A correct round starts at 20 and loses 2 per hint used and 1 per wrong guess
 * beyond the `freeGuesses` (Easy's), never going below 0. Any other round (given up, out of guesses or unanswered)
 * earns 0, however many of its answers were found.
 */
export function roundPoints(answerState: AnswerState, hintsUsed: number, wrongGuesses = 0, freeGuesses = 0): number {
  if (answerState !== CORRECT_ANSWER) {
    return 0;
  }
  const scoredWrong = Math.max(0, wrongGuesses - freeGuesses);
  return Math.max(0, ROUND_START - HINT_COST * hintsUsed - WRONG_GUESS_COST * scoredWrong);
}

/**
 * The fewest points a correct round can earn: every hint used and every wrong guess but the last made. `guessLimit` is
 * the Normal limit (the last wrong guess ends the round), so it is 10 with 3 hints and 5 guesses, 12 with 2 hints.
 */
export function minCorrect(hintCount: number, guessLimit: number): number {
  return roundPoints(CORRECT_ANSWER, hintCount, guessLimit - 1);
}
