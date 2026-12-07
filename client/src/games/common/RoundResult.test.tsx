import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeRoundProps } from "../../test/fixtures";
import GameLayout from "./GameLayout";
import type { Round } from "./Model";
import RoundResult from "./RoundResult";
import type { RoundView } from "./roundView";
import { HINT_COST, roundPoints, WRONG_GUESS_COST } from "./scoring";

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

function renderResult(view: RoundView, round: Round, extra: { animate?: boolean; wrong?: string[] } = {}) {
  return render(
    <RoundResult
      view={view}
      round={round}
      animate={extra.animate}
      answers={["Chad"]}
      wrongGuesses={extra.wrong ?? []}
    />,
  );
}

const score = () => screen.getByTestId("round-score");

/** The `data-state` of each token of one kind in the row, in order (a token in flight is a copy). */
function tokenStates(container: HTMLElement, kind: string): (string | null)[] {
  return Array.from(container.querySelectorAll(`[role="img"] > .gg-token[data-kind="${kind}"]`)).map((t) =>
    t.getAttribute("data-state"),
  );
}
const tag = (kind: string) => screen.queryByTestId(`${kind}-tag`);
const next = () => screen.getByRole("button", { name: /Next round/ });

const banner = () => document.querySelector(".round-result__banner")!;
/** The answer's "+N" in the banner. */
const answerTag = () => banner().querySelector(".round-result__answer-tag");

/** The text of each "+N" label over the score box. */
function gains(container: HTMLElement): (string | null)[] {
  return Array.from(container.querySelectorAll(".round-result__gain")).map((label) => label.textContent);
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("RoundResult", () => {
  it("shows a spinner on a disabled next button while saving, then focuses it", () => {
    const props = makeRoundProps({ answerSave: "saving" });
    const { rerender } = renderResult(makeView(), props);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(within(button).getByRole("status")).toBeInTheDocument();

    rerender(
      <RoundResult view={makeView()} round={{ ...props, answerSave: "saved" }} answers={["Chad"]} wrongGuesses={[]} />,
    );

    expect(next()).toHaveFocus();
    expect(within(screen.getByRole("button")).queryByRole("status")).not.toBeInTheDocument();
  });

  it.each([
    { name: "no hints, no misses", hints: 0, wrong: 0, expected: 20 },
    { name: "a hint and 2 misses", hints: 1, wrong: 2, expected: 16 },
    { name: "every hint and 4 misses", hints: 3, wrong: 4, expected: 10 },
  ])("shows a revisited solved round's final score at once: $name", ({ hints, wrong, expected }) => {
    const points = roundPoints("CORRECT", hints, wrong);
    expect(points).toBe(expected);
    renderResult(makeView({ points, hintsUsed: hints, wrongGuesses: wrong }), makeRoundProps(), {
      wrong: Array.from({ length: wrong }, (_, i) => `Wrong ${i}`),
    });

    expect(screen.getByText("✓", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Correct!")).toBeInTheDocument();
    expect(score()).toHaveTextContent(String(expected));
    expect(next()).toBeEnabled();
  });

  it("shows the answer's points next to Correct!", () => {
    const round = makeRoundProps();
    renderResult(makeView(), round);

    const gain = 20 - HINT_COST * round.hintCount - WRONG_GUESS_COST * round.guessLimit;
    expect(answerTag()).toHaveTextContent(`+${gain}`);
    expect(banner()).toHaveTextContent(`✓ Correct! +${gain}`);
  });

  it("marks a correct partial round as correct, with the answer's points", () => {
    renderResult(makeView({ points: 9, outcome: "partial", hintsUsed: 3, wrongGuesses: 4 }), makeRoundProps());

    expect(banner()).toHaveAttribute("data-result", "correct");
    expect(banner()).toHaveAttribute("data-outcome", "partial");
    // 9, less the one life left.
    expect(answerTag()).toHaveTextContent("+8");
  });

  it("adds the answer's points to the banner as its flight lands", () => {
    vi.useFakeTimers();
    renderResult(makeView(), makeRoundProps(), { animate: true });

    act(() => void vi.advanceTimersByTime(1));
    expect(answerTag()).toBeNull();
    act(() => void vi.advanceTimersByTime(449));
    expect(answerTag()).toHaveTextContent("+9");
  });

  it("shows the answer's points at once when the animation is skipped", () => {
    vi.useFakeTimers();
    renderResult(makeView(), makeRoundProps(), { animate: true });
    expect(answerTag()).toBeNull();

    fireEvent.click(screen.getByText("Round score"));

    expect(answerTag()).toHaveTextContent("+9");
  });

  it.each(["revealed", "outOfGuesses"] as const)("gives a %s banner no points", (result) => {
    renderResult(makeView({ outcome: "missed", result, points: 0, answersFound: 0 }), makeRoundProps());

    expect(answerTag()).toBeNull();
    expect(banner()).not.toHaveTextContent("+");
  });

  it.each([2, 3])("says Correct! for a round with %i answers", (answerCount) => {
    renderResult(makeView({ answerCount }), makeRoundProps());
    expect(screen.getByText("Correct!")).toBeInTheDocument();
  });

  it("lists each wrong guess on its own, leaving the cross unread", () => {
    renderResult(makeView({ wrongGuesses: 2, points: 18 }), makeRoundProps(), { wrong: ["Mali", "Niger"] });

    const items = within(screen.getByRole("list", { name: "Wrong guesses" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent?.trim())).toEqual(["Mali", "Niger"]);
    expect(items[0].querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("starts the score at 0, adds the answer and then each token as it lands, then enables Next", () => {
    vi.useFakeTimers();
    // 1 hint used and 2 wrong guesses: the answer (9), then 2 hints (2 each) and the 3 lives left (1 each).
    const view = makeView({ points: 16, hintsUsed: 1, wrongGuesses: 2 });
    const { container } = renderResult(view, makeRoundProps(), { animate: true });
    const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    const tokenFlyer = () => container.querySelector(".round-result__flyer .gg-token");

    expect(score()).toHaveTextContent(/^0$/);
    expect(next()).toBeDisabled();

    advance(1);
    // The answer flies first, from the banner's check mark, carrying no points of its own.
    expect(container.querySelector(".round-result__flyer")).toHaveTextContent(/^✓$/);
    expect(gains(container)).toEqual([]);

    advance(449);
    expect(score()).toHaveTextContent(/^9$/);
    expect(gains(container)).toEqual(["+9"]);
    expect(container.querySelector(".round-result__gain")).toHaveAttribute("data-kind", "answer");

    // The pause before the first token takes off.
    advance(499);
    expect(tokenFlyer()).toBeNull();
    advance(1);
    expect(tokenFlyer()).not.toBeNull();

    advance(450);
    expect(score()).toHaveTextContent("11");
    // The answer's label is still fading when the first token lands.
    expect(gains(container)).toContain("+2");
    expect(container.querySelector(".round-result__gain:not([data-kind])")).toHaveTextContent("+2");

    advance(10_000);
    expect(score()).toHaveTextContent("16");
    expect(next()).toBeEnabled();
    expect(gains(container)).toEqual([]);
    expect(tokenStates(container, "hint")).toEqual(["banked", "banked", "spent"]);
    // Every life left flies, the last one included.
    expect(tokenStates(container, "life")).toEqual(["banked", "banked", "banked", "spent", "spent"]);
    expect(tag("hint")).toHaveTextContent("+4");
    expect(tag("life")).toHaveTextContent("+3");
  });

  it("banks each token as it takes off, and counts its group's tag up as it lands", () => {
    vi.useFakeTimers();
    const { container } = renderResult(makeView(), makeRoundProps(), { animate: true });
    const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

    // The answer lands at 450, and the first hint takes off at 950.
    advance(949);
    expect(tokenStates(container, "hint")).toEqual(["unused", "unused", "unused"]);
    advance(1);
    expect(tokenStates(container, "hint")).toEqual(["banked", "unused", "unused"]);
    expect(tag("hint")).toBeNull();

    advance(300);
    expect(tokenStates(container, "hint")).toEqual(["banked", "banked", "unused"]);
    advance(150);
    expect(tag("hint")).toHaveTextContent("+2");
    advance(300);
    expect(tag("hint")).toHaveTextContent("+4");
    expect(tag("life")).toBeNull();
  });

  it("enables Next as the last flight lands, then fades and removes its label", () => {
    vi.useFakeTimers();
    const { container } = renderResult(makeView(), makeRoundProps(), { animate: true });
    // The answer lands at 450, then 3 hints and 5 lives take off 300 apart from 950: the last lands at 3500.
    act(() => void vi.advanceTimersByTime(3499));
    expect(next()).toBeDisabled();
    act(() => void vi.advanceTimersByTime(1));
    expect(next()).toBeEnabled();

    act(() => void vi.advanceTimersByTime(900));
    expect(gains(container)).toEqual(["+1"]);
    act(() => void vi.advanceTimersByTime(200));
    expect(gains(container)).toEqual([]);
  });

  it("animates the gain label for its duration token", () => {
    vi.useFakeTimers();
    const animate = vi.fn();
    Object.defineProperty(window.HTMLElement.prototype, "animate", { value: animate, configurable: true });
    try {
      renderResult(makeView(), makeRoundProps(), { animate: true });

      act(() => void vi.advanceTimersByTime(450));

      expect(animate).toHaveBeenLastCalledWith(expect.any(Array), expect.objectContaining({ duration: 1100 }));
    } finally {
      delete (window.HTMLElement.prototype as Partial<HTMLElement>).animate;
    }
  });

  it("removes the gain labels when skipped", () => {
    vi.useFakeTimers();
    const { container } = renderResult(makeView(), makeRoundProps(), { animate: true });
    act(() => void vi.advanceTimersByTime(450));
    expect(gains(container)).toEqual(["+9"]);

    fireEvent.click(screen.getByText("Round score"));

    expect(tag("hint")).toHaveTextContent("+6");
    expect(tag("life")).toHaveTextContent("+5");
    expect(tokenStates(container, "hint")).toEqual(["banked", "banked", "banked"]);
    expect(gains(container)).toEqual([]);
    act(() => void vi.advanceTimersByTime(10_000));
    expect(gains(container)).toEqual([]);
    expect(score()).toHaveTextContent("20");
  });

  it("shows a revisited round's unused tokens banked, with each group's points", () => {
    const { container } = renderResult(makeView({ points: 16, hintsUsed: 1, wrongGuesses: 2 }), makeRoundProps());

    expect(tokenStates(container, "hint")).toEqual(["banked", "banked", "spent"]);
    expect(tokenStates(container, "life")).toEqual(["banked", "banked", "banked", "spent", "spent"]);
    expect(tag("hint")).toHaveTextContent("+4");
    expect(tag("life")).toHaveTextContent("+3");
    expect(screen.getByRole("img", { name: "2 hints left, 4 points" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "3 lives left, 3 points" })).toBeInTheDocument();
  });

  it("jumps to the final state on a tap", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderResult(makeView(), makeRoundProps(), { animate: true });
    expect(score()).toHaveTextContent(/^0$/);

    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(screen.getByText("Round score"));

    expect(score()).toHaveTextContent("20");
    expect(next()).toBeEnabled();
  });

  // The disabled Next button lets taps through (`pointer-events: none`), so a tap on it or beside it hits the panel.
  it("jumps to the final state on a tap anywhere in the panel, leaving Next to show it is still saving", () => {
    vi.useFakeTimers();
    const round = makeRoundProps({ answerSave: "saving" });
    render(
      <GameLayout
        topBar={null}
        map={<p>The map</p>}
        panel={<RoundResult view={makeView()} round={round} animate answers={["Chad"]} wrongGuesses={[]} />}
        over
      />,
    );
    fireEvent.click(screen.getByText("The map"));
    expect(score()).toHaveTextContent(/^0$/);

    fireEvent.click(screen.getByRole("complementary"));

    expect(score()).toHaveTextContent("20");
    expect(next()).toBeDisabled();
    expect(next()).toHaveAttribute("aria-busy", "true");
    expect(within(next()).getByRole("status")).toBeInTheDocument();
    expect(round.nextRound).not.toHaveBeenCalled();
  });

  it.each([
    { name: "seconds", fly: "0.3s", step: "0.2s", duration: 300 },
    { name: "milliseconds", fly: "250ms", step: "100ms", duration: 250 },
  ])("animates each token for the duration token in $name", ({ fly, step, duration }) => {
    vi.useFakeTimers();
    const tokens: Record<string, string> = { "--gg-duration-fly": fly, "--gg-duration-fly-step": step };
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: (name: string) => tokens[name] ?? "" }));
    const animate = vi.fn();
    Object.defineProperty(window.HTMLElement.prototype, "animate", { value: animate, configurable: true });
    try {
      renderResult(makeView(), makeRoundProps(), { animate: true });

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(animate).toHaveBeenCalledTimes(1);
      expect(animate.mock.calls[0][1]).toMatchObject({ duration });

      act(() => {
        vi.advanceTimersByTime(10_000);
      });
      expect(score()).toHaveTextContent("20");
      expect(next()).toBeEnabled();
    } finally {
      delete (window.HTMLElement.prototype as Partial<HTMLElement>).animate;
    }
  });

  it("ignores a tap once the animation has finished", () => {
    vi.useFakeTimers();
    renderResult(makeView(), makeRoundProps(), { animate: true });
    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    fireEvent.click(screen.getByText("Round score"));

    expect(score()).toHaveTextContent("20");
    expect(next()).toBeEnabled();
  });

  it("offers to retry when the answer couldn't be saved", () => {
    const round = makeRoundProps({ answerSave: "failed" });
    renderResult(makeView(), round);

    expect(screen.getByText("Couldn't save your answer.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(round.retryAnswer).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: /Next round/ })).not.toBeInTheDocument();
  });

  it("shows the final state at once with reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query }));
    renderResult(makeView(), makeRoundProps(), { animate: true });

    expect(score()).toHaveTextContent("20");
    expect(next()).toBeEnabled();
    expect(tag("hint")).toHaveTextContent("+6");
    expect(tag("life")).toHaveTextContent("+5");
  });

  it("never flies Easy's free hearts: 3 free wrong guesses and 1 scored one still total 19", () => {
    vi.useFakeTimers();
    const round = makeRoundProps({ difficulty: "EASY", guessLimit: 8 });
    const { container } = renderResult(makeView({ points: 19, wrongGuesses: 4 }), round, { animate: true });

    expect(score()).toHaveTextContent(/^0$/);
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(score()).toHaveTextContent("19");
    expect(tokenStates(container, "free")).toEqual(["spent", "spent", "spent"]);
    expect(tag("free")).toBeNull();
  });

  it("never banks Easy's unused free hearts", () => {
    const round = makeRoundProps({ difficulty: "EASY", guessLimit: 8 });
    const { container } = renderResult(makeView({ points: 20, wrongGuesses: 1 }), round);

    expect(tokenStates(container, "free")).toEqual(["unused", "unused", "spent"]);
    expect(tag("free")).toBeNull();
  });

  it("flies no answer when the tokens left add up to the whole score", () => {
    vi.useFakeTimers();
    // A score below what the tokens add: the answer is worth nothing, so only the tokens fly.
    const { container } = renderResult(makeView({ points: 3 }), makeRoundProps(), { animate: true });

    act(() => {
      vi.advanceTimersByTime(1);
    });
    // With no answer flight, the first token takes off at once.
    expect(container.querySelector(".round-result__flyer .gg-token")).not.toBeNull();
    expect(container.querySelector(".round-result__flyer")).not.toHaveTextContent("✓");

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(score()).toHaveTextContent(/^3$/);
    expect(next()).toBeEnabled();
    expect(answerTag()).toBeNull();
  });

  it("leaves the outcome off a banner whose view has none", () => {
    renderResult(makeView({ outcome: null }), makeRoundProps());

    expect(screen.getByText("Correct!").closest(".round-result__banner")).not.toHaveAttribute("data-outcome");
  });

  it("gives the answer of a round with fewer hints the points they don't add", () => {
    vi.useFakeTimers();
    const round = makeRoundProps({ hintCount: 2 });
    renderResult(makeView({ points: 20 }), round, { animate: true });

    act(() => {
      vi.advanceTimersByTime(450);
    });
    // 20, less 2 hints at 2 and 5 lives at 1.
    expect(score()).toHaveTextContent("11");
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(score()).toHaveTextContent("20");
  });

  it("says the answer was revealed, for no points, with the answers and the guesses", () => {
    const view = makeView({ outcome: "missed", result: "revealed", points: 0, answersFound: 0, hintsUsed: 2 });
    const { container } = renderResult(view, makeRoundProps(), { wrong: ["Mali"] });

    const banner = screen.getByText("Answer revealed");
    expect(banner).toHaveAttribute("data-outcome", "missed");
    expect(banner).toHaveAttribute("data-result", "revealed");
    expect(screen.getByRole("status")).toHaveAttribute("data-outcome", "missed");
    expect(screen.getByRole("status")).toHaveTextContent(/^Round score0$/);
    expect(screen.queryByText("+0", { exact: false })).not.toBeInTheDocument();
    // The tokens stay as they were left: nothing earned, so nothing banked or tagged.
    expect(tokenStates(container, "hint")).toEqual(["unused", "spent", "spent"]);
    expect(tag("hint")).toBeNull();
    expect(tag("life")).toBeNull();
    expect(screen.getByRole("img", { name: "1 of 3 hints left" })).toBeInTheDocument();
    expect(screen.getByText("The answer was")).toBeInTheDocument();
    expect(screen.getByText("Chad")).toBeInTheDocument();
    expect(screen.getByText("Your guesses:")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Wrong guesses" })).toHaveTextContent("Mali");
    expect(next()).toBeEnabled();
  });

  it("says the guesses ran out, for no points", () => {
    const view = makeView({ outcome: "missed", result: "outOfGuesses", points: 0, answersFound: 0 });
    renderResult(view, makeRoundProps());

    expect(screen.getByText("Out of guesses")).toBeInTheDocument();
    expect(score()).toHaveTextContent(/^0$/);
    expect(screen.queryByText(/Answer revealed/)).not.toBeInTheDocument();
  });

  it("offers the next round when there is one", async () => {
    const round = makeRoundProps({ hasNextRound: true });
    renderResult(makeView(), round);

    await userEvent.setup().click(next());

    expect(round.nextRound).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "See results" })).not.toBeInTheDocument();
  });

  it("offers the results on the last round", async () => {
    const round = makeRoundProps({ hasNextRound: false });
    renderResult(makeView(), round);

    await userEvent.setup().click(screen.getByRole("button", { name: "See results" }));

    expect(round.showSummary).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: /Next round/ })).not.toBeInTheDocument();
  });
});
