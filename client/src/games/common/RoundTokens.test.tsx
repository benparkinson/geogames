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
} = {}) {
  return render(
    <RoundTokens
      hintCount={hintCount}
      hintsUsed={hintsUsed}
      guessLimit={guessLimit}
      wrongGuesses={wrongGuesses}
      difficulty={difficulty}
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
  it("starts with every token unused and worth 20", () => {
    const { container } = renderTokens();

    expect(screen.getByRole("img", { name: "3 of 3 hints left, 2 points each" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "5 of 5 lives left, 1 point each" })).toBeInTheDocument();
    expect(states(container, "hint")).toEqual(["unused", "unused", "unused"]);
    expect(states(container, "life")).toEqual(["unused", "unused", "unused", "unused", "unused"]);
    expect(container.querySelectorAll('[data-kind="free"]')).toHaveLength(0);
    expect(screen.getByTestId("round-status")).toHaveTextContent(/worth 20$/);
  });

  it("is worth 17 with no hints and 3 wrong guesses, the hearts spent from the right", () => {
    const { container } = renderTokens({ wrongGuesses: 3 });

    expect(screen.getByRole("img", { name: "2 of 5 lives left, 1 point each" })).toBeInTheDocument();
    expect(states(container, "life")).toEqual(["unused", "unused", "spent", "spent", "spent"]);
    expect(screen.getByTestId("round-status")).toHaveTextContent(/worth 17$/);
  });

  it("spends hints from the right, 2 points each", () => {
    const { container } = renderTokens({ hintsUsed: 2, wrongGuesses: 1 });

    expect(screen.getByRole("img", { name: "1 of 3 hints left, 2 points each" })).toBeInTheDocument();
    expect(states(container, "hint")).toEqual(["unused", "spent", "spent"]);
    expect(screen.getByTestId("round-status")).toHaveTextContent(/worth 15$/);
  });

  it("shows Easy's 3 free hearts before the scoring ones, worth 20 at the start", () => {
    const { container } = renderTokens({ guessLimit: 8, difficulty: "EASY" });

    expect(screen.getByRole("img", { name: "3 of 3 free lives left" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "5 of 5 lives left, 1 point each" })).toBeInTheDocument();
    const kinds = Array.from(container.querySelectorAll(".gg-token")).map((t) => t.getAttribute("data-kind"));
    expect(kinds).toEqual(["hint", "hint", "hint", "free", "free", "free", "life", "life", "life", "life", "life"]);
    expect(screen.getByTestId("round-status")).toHaveTextContent(/worth 20$/);
  });

  it("uses Easy's free hearts first: 3 free and 1 wrong is worth 19", () => {
    const { container } = renderTokens({ guessLimit: 8, difficulty: "EASY", wrongGuesses: 4 });

    expect(screen.getByRole("img", { name: "0 of 3 free lives left" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "4 of 5 lives left, 1 point each" })).toBeInTheDocument();
    expect(states(container, "free")).toEqual(["spent", "spent", "spent"]);
    expect(states(container, "life")).toEqual(["unused", "unused", "unused", "unused", "spent"]);
    expect(screen.getByTestId("round-status")).toHaveTextContent(/worth 19$/);
  });

  it("spends a free heart without lowering the worth", () => {
    renderTokens({ guessLimit: 8, difficulty: "EASY", wrongGuesses: 2 });

    expect(screen.getByRole("img", { name: "1 of 3 free lives left" })).toBeInTheDocument();
    expect(screen.getByTestId("round-status")).toHaveTextContent(/worth 20$/);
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

  it("is a status, so a change is announced", () => {
    renderTokens();

    expect(screen.getByRole("status")).toBe(screen.getByTestId("round-status"));
  });
});
