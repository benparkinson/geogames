import { describe, expect, it } from "vitest";
import type { AnswerState } from "./Model";
import { correctPoints, freeGuesses, roundPoints } from "./scoring";

// The same table is in the backend's ScoringTest. Keep them identical.
const table: [state: AnswerState, hintsUsed: number, wrongGuesses: number, freeGuesses: number, points: number][] = [
  ["CORRECT", 0, 0, 0, 20],
  ["CORRECT", 1, 2, 0, 16],
  ["CORRECT", 2, 1, 0, 15],
  ["CORRECT", 3, 0, 0, 14],
  ["CORRECT", 3, 4, 0, 10],
  ["OUT_OF_GUESSES", 0, 5, 0, 0],
  ["GAVE_UP", 0, 0, 0, 0],
  ["UNANSWERED", 0, 0, 0, 0],
  ["CORRECT", 0, 4, 3, 19],
  ["CORRECT", 9, 9, 0, 0],
];

describe("roundPoints", () => {
  it.each(table)("a %s round with %i hints, %i wrong and %i free is %i", (state, hints, wrong, free, points) => {
    expect(roundPoints(state, hints, wrong, free)).toBe(points);
  });

  it("uses Easy's free guesses first", () => {
    expect(roundPoints("CORRECT", 0, 3, freeGuesses("EASY"))).toBe(20);
    expect(roundPoints("CORRECT", 0, 3, freeGuesses("NORMAL"))).toBe(17);
    expect(roundPoints("CORRECT", 0, 3, freeGuesses("HARD"))).toBe(17);
  });
});

describe("correctPoints", () => {
  it("is what a correct round keeps with every hint and all but the last wrong guess", () => {
    expect(correctPoints(3, 5)).toBe(9);
    expect(correctPoints(2, 5)).toBe(11);
  });
});
