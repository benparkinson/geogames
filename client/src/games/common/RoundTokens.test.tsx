import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Difficulty } from "../../api/types";
import RoundTokens from "./RoundTokens";

function renderTokens({
  hintCount = 3,
  hintsUsed = 0,
  guessLimit = 5,
  wrongGuesses = 0,
  difficulty = "NORMAL" as Difficulty,
  finished = false,
  earned = false,
  hintsBanked = 0,
  livesBanked = 0,
  hintsTag = undefined as number | undefined,
  livesTag = undefined as number | undefined,
} = {}) {
  return render(
    <RoundTokens
      hintCount={hintCount}
      hintsUsed={hintsUsed}
      guessLimit={guessLimit}
      wrongGuesses={wrongGuesses}
      difficulty={difficulty}
      finished={finished}
      earned={earned}
      hintsBanked={hintsBanked}
      livesBanked={livesBanked}
      hintsTag={hintsTag}
      livesTag={livesTag}
    />,
  );
}

/** The `data-state` of each token of one kind, in order. */
function states(container: HTMLElement, kind: string): (string | null)[] {
  return Array.from(container.querySelectorAll(`.gg-token[data-kind="${kind}"]`)).map((t) =>
    t.getAttribute("data-state"),
  );
}

describe("RoundTokens", () => {
  it("starts with every token unused", () => {
    const { container } = renderTokens();

    expect(screen.getByRole("img", { name: "3 of 3 hints left, 2 points each" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "5 of 5 lives left, 1 point each" })).toBeInTheDocument();
    expect(states(container, "hint")).toEqual(["unused", "unused", "unused"]);
    expect(states(container, "life")).toEqual(["unused", "unused", "unused", "unused", "unused"]);
    expect(container.querySelectorAll('[data-kind="free"]')).toHaveLength(0);
  });

  it("spends hearts from the right", () => {
    const { container } = renderTokens({ wrongGuesses: 3 });

    expect(screen.getByRole("img", { name: "2 of 5 lives left, 1 point each" })).toBeInTheDocument();
    expect(states(container, "life")).toEqual(["unused", "unused", "spent", "spent", "spent"]);
  });

  it("spends hints from the right, 2 points each", () => {
    const { container } = renderTokens({ hintsUsed: 2, wrongGuesses: 1 });

    expect(screen.getByRole("img", { name: "1 of 3 hints left, 2 points each" })).toBeInTheDocument();
    expect(states(container, "hint")).toEqual(["unused", "spent", "spent"]);
  });

  it("shows Easy's 3 free hearts before the scoring ones", () => {
    const { container } = renderTokens({ guessLimit: 8, difficulty: "EASY" });

    expect(screen.getByRole("img", { name: "3 of 3 free lives left" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "5 of 5 lives left, 1 point each" })).toBeInTheDocument();
    const kinds = Array.from(container.querySelectorAll(".gg-token")).map((t) => t.getAttribute("data-kind"));
    expect(kinds).toEqual(["hint", "hint", "hint", "free", "free", "free", "life", "life", "life", "life", "life"]);
  });

  it("uses Easy's free hearts first: 3 free and 1 wrong leave 4 of 5 lives", () => {
    const { container } = renderTokens({ guessLimit: 8, difficulty: "EASY", wrongGuesses: 4 });

    expect(screen.getByRole("img", { name: "0 of 3 free lives left" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "4 of 5 lives left, 1 point each" })).toBeInTheDocument();
    expect(states(container, "free")).toEqual(["spent", "spent", "spent"]);
    expect(states(container, "life")).toEqual(["unused", "unused", "unused", "unused", "spent"]);
  });

  it("spends a free heart before a scoring one", () => {
    renderTokens({ guessLimit: 8, difficulty: "EASY", wrongGuesses: 2 });

    expect(screen.getByRole("img", { name: "1 of 3 free lives left" })).toBeInTheDocument();
  });

  it("draws as many bulbs as the round has hints", () => {
    const { container } = renderTokens({ hintCount: 2, guessLimit: 8, difficulty: "EASY" });

    expect(screen.getByRole("img", { name: "2 of 2 hints left, 2 points each" })).toBeInTheDocument();
    expect(states(container, "hint")).toHaveLength(2);
  });

  it("uses the singular for one life left", () => {
    renderTokens({ wrongGuesses: 4 });

    expect(screen.getByRole("img", { name: "1 of 5 lives left, 1 point each" })).toBeInTheDocument();
  });

  it("uses the singular for a round of one life", () => {
    renderTokens({ guessLimit: 1 });

    expect(screen.getByRole("img", { name: "1 of 1 life left, 1 point each" })).toBeInTheDocument();
  });

  it.each([
    { name: "2 or more guesses left", options: { wrongGuesses: 3 }, marked: 0 },
    { name: "1 guess left", options: { wrongGuesses: 4 }, marked: 1 },
    { name: "none left", options: { wrongGuesses: 5 }, marked: 0 },
    { name: "Easy, 1 free and 1 paid left", options: { guessLimit: 4, difficulty: "EASY" as const, wrongGuesses: 2 }, marked: 0 }, // prettier-ignore
    { name: "Easy, only 1 paid left", options: { guessLimit: 8, difficulty: "EASY" as const, wrongGuesses: 7 }, marked: 1 }, // prettier-ignore
    { name: "a finished round", options: { wrongGuesses: 4, finished: true }, marked: 0 },
    { name: "a limit of 1", options: { guessLimit: 1 }, marked: 0 },
  ])("marks the last life as a warning: $name", ({ options, marked }) => {
    const { container } = renderTokens(options);

    const last = container.querySelectorAll("[data-last]");
    expect(last).toHaveLength(marked);
    last.forEach((token) => {
      expect(token).toHaveAttribute("data-kind", "life");
      expect(token).toHaveAttribute("data-state", "unused");
    });
  });

  it("draws banked tokens first, with their group's points after them", () => {
    const options = { hintsUsed: 1, wrongGuesses: 2, finished: true, earned: true };
    const { container } = renderTokens({ ...options, hintsBanked: 2, livesBanked: 1, hintsTag: 4, livesTag: 1 });

    expect(states(container, "hint")).toEqual(["banked", "banked", "spent"]);
    expect(states(container, "life")).toEqual(["banked", "unused", "unused", "spent", "spent"]);
    expect(screen.getByTestId("hint-tag")).toHaveTextContent("+4");
    expect(screen.getByTestId("life-tag")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("img", { name: "2 hints left, 4 points" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "3 lives left, 3 points" })).toBeInTheDocument();
  });

  it("names a finished group with nothing left, or nothing earned, without points", () => {
    renderTokens({ hintsUsed: 3, wrongGuesses: 2, finished: true });

    expect(screen.getByRole("img", { name: "0 of 3 hints left" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "3 of 5 lives left" })).toBeInTheDocument();
    expect(screen.queryByTestId("hint-tag")).not.toBeInTheDocument();
  });

  it("is a status, so a change is announced", () => {
    renderTokens();

    expect(screen.getByRole("status")).toBe(screen.getByTestId("round-status"));
  });
});
