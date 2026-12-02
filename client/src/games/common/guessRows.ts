import { foundAnswers, Guess, GuessClue, GuessState } from "./guessReducer";

/** One row of the round's guess list. */
export type GuessRow =
  | { kind: "found"; text: string }
  | { kind: "wrong"; text: string; clue?: GuessClue; free: boolean }
  | { kind: "missed"; text: string };

/**
 * The rows of the guess list: every guess in the order it was made (an answer found, or a wrong guess), then, once
 * the answers are revealed, the answers that weren't found. The first `freeGuesses` wrong guesses (Easy's) are free.
 */
export function guessListRows(state: GuessState, allAnswers: string[], freeGuesses = 0): GuessRow[] {
  let wrongSoFar = 0;
  const rows: GuessRow[] = state.guesses.map((guess: Guess) => {
    if (guess.answer !== null) {
      return { kind: "found", text: guess.answer };
    }
    const free = wrongSoFar++ < freeGuesses;
    return guess.clue
      ? { kind: "wrong", text: guess.text, clue: guess.clue, free }
      : { kind: "wrong", text: guess.text, free };
  });
  const found = foundAnswers(state);
  const missed = state.gaveUp ? allAnswers.filter((answer) => !found.includes(answer)) : [];
  missed.forEach((text) => rows.push({ kind: "missed", text }));
  return rows;
}

/**
 * The two groups of a finished round's guess list: every answer, in the order of `allAnswers`, then the wrong guesses
 * in the order they were made. The answers come first so a small screen never hides them.
 */
export function finishedRows(
  state: GuessState,
  allAnswers: string[],
  freeGuesses = 0,
): { answers: GuessRow[]; wrong: GuessRow[] } {
  const found = foundAnswers(state);
  return {
    answers: allAnswers.map((text) => ({ kind: found.includes(text) ? "found" : "missed", text })),
    wrong: guessListRows(state, allAnswers, freeGuesses).filter((row) => row.kind === "wrong"),
  };
}
