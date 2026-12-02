import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { makeRoundProps } from "../../test/fixtures";
import RoundResult from "./RoundResult";
import type { RoundView } from "./roundView";

function makeView(overrides: Partial<RoundView> = {}): RoundView {
  return {
    answerState: "CORRECT",
    points: 20,
    outcome: "full",
    result: "correct",
    hintsUsed: 0,
    answersFound: 1,
    answerCount: 1,
    wrongGuesses: 0,
    hintTexts: [],
    continentText: null,
    ...overrides,
  };
}

/** The banner is the live status: its outcome, the title and the points. */
function expectBanner({
  outcome,
  result,
  label,
  points,
}: {
  outcome: string;
  result?: string;
  label: string;
  points: string;
}): void {
  const banner = screen.getByRole("status");
  expect(banner).toHaveAttribute("data-outcome", outcome);
  if (result === undefined) {
    expect(banner).not.toHaveAttribute("data-result");
  } else {
    expect(banner).toHaveAttribute("data-result", result);
  }
  expect(banner).toHaveTextContent(`${label} ${points}`);
}

const bar = () => screen.getByRole("img", { name: /of 20 points/ });

describe("RoundResult", () => {
  it("shows a spinner on a disabled next button while saving, then focuses it", () => {
    const props = makeRoundProps({ answerSave: "saving" });
    const { rerender } = render(<RoundResult view={makeView()} round={props} />);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(within(button).getByRole("status")).toBeInTheDocument();

    rerender(<RoundResult view={makeView()} round={{ ...props, answerSave: "saved" }} />);

    expect(screen.getByRole("button", { name: /Next round/ })).toHaveFocus();
    expect(within(screen.getByRole("button")).queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows the title, the points and a bar out of 20", () => {
    const view = makeView({ points: 18, outcome: "good", hintsUsed: 1 });
    render(<RoundResult view={view} round={makeRoundProps()} />);

    expectBanner({ outcome: "good", label: "Correct!", points: "+18" });
    expect(screen.getByRole("img", { name: "18 of 20 points" })).toBeInTheDocument();
  });

  it("says the answer was revealed, for no points", () => {
    const view = makeView({
      outcome: "missed",
      result: "revealed",
      points: 0,
      answersFound: 0,
      hintsUsed: 2,
    });
    render(<RoundResult view={view} round={makeRoundProps()} />);

    expectBanner({ outcome: "missed", result: "revealed", label: "Answer revealed", points: "+0" });
    expect(screen.queryByText(/Correct/)).not.toBeInTheDocument();
  });

  it("says the guesses ran out, for no points", () => {
    const view = makeView({
      outcome: "missed",
      result: "outOfGuesses",
      points: 0,
      answersFound: 0,
    });
    render(<RoundResult view={view} round={makeRoundProps()} />);

    expectBanner({ outcome: "missed", result: "outOfGuesses", label: "Out of guesses", points: "+0" });
    expect(screen.queryByText(/Answer revealed/)).not.toBeInTheDocument();
  });

  it("scores a round given up part way as nothing", () => {
    const view = makeView({ outcome: "missed", result: "revealed", points: 0, answersFound: 2, answerCount: 3 });
    render(<RoundResult view={view} round={makeRoundProps()} />);

    expectBanner({ outcome: "missed", result: "revealed", label: "Answer revealed", points: "+0" });
    expect(screen.getByRole("img", { name: "0 of 20 points" })).toBeInTheDocument();
  });

  it("fills the bar for a round that has just ended", () => {
    render(<RoundResult view={makeView()} round={makeRoundProps()} animate />);

    expect(bar()).toHaveAttribute("data-animate", "true");
    expect(bar()).toHaveAttribute("data-full", "true");
  });

  it("shows a revisited round's bar already filled, with no animation", () => {
    render(<RoundResult view={makeView()} round={makeRoundProps()} />);

    expect(bar()).not.toHaveAttribute("data-animate");
    expect(bar()).toHaveAttribute("data-full", "true");
  });

  it("focuses the next round button at once, while the bar fills", () => {
    render(<RoundResult view={makeView()} round={makeRoundProps({ hasNextRound: true })} animate />);

    expect(screen.getByRole("button", { name: /Next round/ })).toHaveFocus();
  });

  it("offers the next round when there is one", async () => {
    const round = makeRoundProps({ hasNextRound: true });
    render(<RoundResult view={makeView()} round={round} />);

    await userEvent.setup().click(screen.getByRole("button", { name: /Next round/ }));

    expect(round.nextRound).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "See results" })).not.toBeInTheDocument();
  });

  it("offers the results on the last round", async () => {
    const round = makeRoundProps({ hasNextRound: false });
    render(<RoundResult view={makeView()} round={round} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "See results" }));

    expect(round.showSummary).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: /Next round/ })).not.toBeInTheDocument();
  });
});
