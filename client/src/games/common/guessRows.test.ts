import { describe, expect, it } from "vitest";
import { finishedRows, guessListRows } from "./guessRows";
import type { Guess, GuessState } from "./guessReducer";

function stateOf(guesses: Guess[], overrides: Partial<GuessState> = {}): GuessState {
  return { guesses, gaveUp: false, outOfGuesses: false, over: false, hintsUsed: 0, foundAtHint: [], ...overrides };
}

describe("guessListRows", () => {
  it("has no rows before the first guess", () => {
    expect(guessListRows(stateOf([]), ["A", "B", "C"])).toEqual([]);
  });

  it("lists guesses in the order they were made, ", () => {
    const state = stateOf([
      { text: "peru", answer: null },
      { text: "france", answer: "France" },
      { text: "Chile", answer: null, clue: { km: 10, bearing: 90 } },
    ]);

    expect(guessListRows(state, ["France", "Spain", "Italy"])).toEqual([
      { kind: "wrong", text: "peru", free: false },
      { kind: "found", text: "France" },
      { kind: "wrong", text: "Chile", clue: { km: 10, bearing: 90 }, free: false },
    ]);
  });

  it("shows the answers that were not found as missed once revealed, whatever order they were found in", () => {
    const state = stateOf([{ text: "italy", answer: "Italy" }], { gaveUp: true, over: true });

    expect(guessListRows(state, ["France", "Spain", "Italy"])).toEqual([
      { kind: "found", text: "Italy" },
      { kind: "missed", text: "France" },
      { kind: "missed", text: "Spain" },
    ]);
  });

  it("lists a wrong guess in a round with one answer", () => {
    expect(guessListRows(stateOf([{ text: "peru", answer: null }]), ["France"])).toEqual([
      { kind: "wrong", text: "peru", free: false },
    ]);
  });
});

describe("finishedRows", () => {
  it("lists every answer in the answers' order when out of guesses with one found", () => {
    const state = stateOf(
      [
        { text: "peru", answer: null },
        { text: "spain", answer: "Spain" },
      ],
      { gaveUp: true, outOfGuesses: true, over: true },
    );

    expect(finishedRows(state, ["France", "Spain"])).toEqual({
      answers: [
        { kind: "missed", text: "France" },
        { kind: "found", text: "Spain" },
      ],
      wrong: [{ kind: "wrong", text: "peru", free: false }],
    });
  });

  it("has every answer found in a won round, with its wrong guesses apart", () => {
    const state = stateOf(
      [
        { text: "spain", answer: "Spain" },
        { text: "Chile", answer: null, clue: { km: 10, bearing: 90 } },
        { text: "france", answer: "France" },
      ],
      { over: true },
    );

    expect(finishedRows(state, ["France", "Spain"])).toEqual({
      answers: [
        { kind: "found", text: "France" },
        { kind: "found", text: "Spain" },
      ],
      wrong: [{ kind: "wrong", text: "Chile", clue: { km: 10, bearing: 90 }, free: false }],
    });
  });

  it("puts a single missed answer apart from the wrong guesses after a give up", () => {
    const wrong = ["a", "b", "c"].map((text) => ({ text, answer: null }));

    const rows = finishedRows(stateOf(wrong, { gaveUp: true, over: true }), ["France"]);

    expect(rows.answers).toEqual([{ kind: "missed", text: "France" }]);
    expect(rows.wrong.map((row) => row.text)).toEqual(["a", "b", "c"]);
  });

  it("marks the first free wrong guesses free, skipping found answers", () => {
    const guesses = [
      { text: "a", answer: null },
      { text: "France", answer: "France" },
      { text: "b", answer: null },
      { text: "c", answer: null },
    ];

    const rows = guessListRows(stateOf(guesses), ["France"], 2);

    expect(rows.map((row) => (row.kind === "wrong" ? row.free : row.kind))).toEqual([true, "found", true, false]);
    expect(
      finishedRows(stateOf(guesses, { over: true }), ["France"], 2).wrong.map(
        (row) => row.kind === "wrong" && row.free,
      ),
    ).toEqual([true, true, false]);
  });

  it("has no wrong rows without wrong guesses", () => {
    expect(finishedRows(stateOf([], { gaveUp: true, over: true }), ["France"]).wrong).toEqual([]);
  });
});
