import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, Notice, Spinner } from "../../ui";
import { Round } from "./Model";
import RoundTokens from "./RoundTokens";
import type { RoundView } from "./roundView";
import { freeGuesses, HINT_COST, minCorrect, WRONG_GUESS_COST } from "./scoring";
import { NextIcon } from "../../ui/icons";

/** The verdict of a solved round: "Both" and "All three" for rounds with 2 and 3 answers. */
function solvedTitle(answerCount: number): string {
  if (answerCount === 2) return "Both";
  if (answerCount === 3) return "All three";
  return "Correct!";
}

/** A duration token ("600ms" or "0.6s") in milliseconds. */
function durationToken(name: string, fallback: number): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const amount = parseFloat(value);
  if (Number.isNaN(amount)) return fallback;
  return value.endsWith("ms") ? amount : amount * 1000;
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** One token that flies into the score box: its slot, and the points it adds. */
interface Flight {
  slot: Element;
  gain: number;
}

export default function RoundResult({
  view,
  round,
  animate = false,
  answers,
  wrongGuesses,
}: {
  view: RoundView;
  round: Round;
  /** Play the score animation: for a round that has just ended, not one revisited. */
  animate?: boolean;
  /** Every answer's name. */
  answers: string[];
  /** The text of each wrong guess, in the order made. */
  wrongGuesses: string[];
}): React.JSX.Element {
  const { result, outcome, points } = view;
  const solved = result === "correct";
  const free = freeGuesses(round.difficulty);
  const lives = Math.max(0, round.guessLimit - free);
  const hintsLeft = Math.max(0, round.hintCount - view.hintsUsed);
  const livesLeft = Math.max(0, lives - Math.max(0, view.wrongGuesses - free));
  // Every hint left flies, and every life left but the one that made the last guess.
  const flightCount = solved ? hintsLeft + Math.max(0, livesLeft - 1) : 0;
  const start = minCorrect(round.hintCount, lives);
  // Whether this panel plays the animation is decided once, when it appears.
  const [playing] = useState(() => animate && flightCount > 0 && !prefersReducedMotion());
  const [shown, setShown] = useState(playing ? start : points);
  const [done, setDone] = useState(!playing);
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    if (!solved || !stage.current || !box.current) return;
    const root = stage.current;
    const scoreBox = box.current;
    const slots = (kind: string) => Array.from(root.querySelectorAll(`.gg-token[data-kind="${kind}"]`));
    const flights: Flight[] = [
      ...slots("hint")
        .slice(0, hintsLeft)
        .map((slot) => ({ slot, gain: HINT_COST })),
      ...slots("life")
        .slice(0, Math.max(0, livesLeft - 1))
        .map((slot) => ({ slot, gain: WRONG_GUESS_COST })),
    ];
    const markSpent = (slot: Element) => slot.setAttribute("data-state", "spent");
    const restore = () => flights.forEach((flight) => flight.slot.setAttribute("data-state", "unused"));
    if (!playing) {
      flights.forEach((flight) => markSpent(flight.slot));
      return restore;
    }
    const timers: number[] = [];
    const flyers: HTMLElement[] = [];
    let finished = false;
    skipRef.current = () => {
      if (finished) return;
      finished = true;
      timers.forEach(window.clearTimeout);
      flyers.forEach((flyer) => flyer.remove());
      flights.forEach((flight) => markSpent(flight.slot));
      setShown(points);
      setDone(true);
    };
    const flightMs = durationToken("--gg-duration-fly", 600);
    const stepMs = durationToken("--gg-duration-fly-step", 400);
    let total = start;
    flights.forEach((flight, i) => {
      timers.push(
        window.setTimeout(() => {
          // Measured now, so the flight lands in the box at any width.
          const stageRect = root.getBoundingClientRect();
          const boxRect = scoreBox.getBoundingClientRect();
          const rect = flight.slot.getBoundingClientRect();
          markSpent(flight.slot);
          const flyer = document.createElement("span");
          flyer.className = "round-result__flyer";
          flyer.style.left = `${rect.left - stageRect.left}px`;
          flyer.style.top = `${rect.top - stageRect.top}px`;
          flyer.style.width = `${rect.width}px`;
          flyer.style.height = `${rect.height}px`;
          const icon = flight.slot.cloneNode(true) as Element;
          icon.setAttribute("data-state", "unused");
          const label = document.createElement("span");
          label.className = "round-result__flyer-gain gg-mono";
          label.textContent = `+${flight.gain}`;
          flyer.append(icon, label);
          root.append(flyer);
          flyers.push(flyer);
          const dx = boxRect.right - 48 - rect.left - rect.width / 2;
          const dy = boxRect.top + boxRect.height / 2 - rect.top - rect.height / 2;
          if (typeof flyer.animate === "function") {
            flyer.animate(
              [
                { transform: "translate(0,0) scale(1)", opacity: 1 },
                { transform: `translate(${dx * 0.3}px,-24px) scale(1.25)`, opacity: 1, offset: 0.3 },
                { transform: `translate(${dx}px,${dy}px) scale(0.5)`, opacity: 0 },
              ],
              { duration: flightMs, easing: "ease-in", fill: "forwards" },
            );
          }
          timers.push(
            window.setTimeout(() => {
              flyer.remove();
              total += flight.gain;
              setShown(total);
              if (i === flights.length - 1) {
                finished = true;
                setDone(true);
              }
            }, flightMs),
          );
        }, i * stepMs),
      );
    });
    return () => {
      timers.forEach(window.clearTimeout);
      flyers.forEach((flyer) => flyer.remove());
      restore();
    };
    // A finished round's view doesn't change, so this runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A finished round always has both; the types allow null for a round still being played.
  const outcomeAttr = outcome ?? undefined;
  const guessesLine = wrongGuesses.length > 0 && (
    <p className="round-result__guesses">
      {solved ? "" : "Your guesses: "}
      {wrongGuesses.join(", ")}
    </p>
  );

  return (
    <div className="round-result" onClick={() => skipRef.current()}>
      {solved ? (
        <div className="round-result__banner" data-outcome={outcomeAttr} data-result="correct">
          <div className="round-result__label">
            <span aria-hidden="true">✓ </span>
            {solvedTitle(view.answerCount)}
          </div>
        </div>
      ) : (
        <div
          className="round-result__banner"
          data-outcome={outcomeAttr}
          data-result={result as string}
          role="status"
          aria-live="polite"
        >
          <div className="round-result__label">
            <span aria-hidden="true">× </span>
            {result === "outOfGuesses" ? "Out of guesses" : "Answer revealed"}
          </div>{" "}
          <span className="round-result__points gg-mono">+0</span>
        </div>
      )}
      {solved ? (
        <>
          <p
            className="round-result__answers"
            role="group"
            aria-label={`Answers: ${view.answersFound} of ${view.answerCount} found`}
          >
            {answers.join(", ")}
          </p>
          {guessesLine}
          <div ref={stage} className="round-result__stage">
            <RoundTokens
              hintCount={round.hintCount}
              hintsUsed={view.hintsUsed}
              guessLimit={round.guessLimit}
              wrongGuesses={view.wrongGuesses}
              difficulty={round.difficulty}
              hideWorth
            />
            <div ref={box} className="round-result__score" role="status" aria-live="polite">
              <span>Round score</span>
              <span key={shown} className="round-result__count gg-mono" data-testid="round-score">
                {shown}
              </span>
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="round-result__lead">The answer was</p>
          <p
            className="round-result__answers"
            role="group"
            aria-label={`Answers: ${view.answersFound} of ${view.answerCount} found`}
          >
            {answers.join(", ")}
          </p>
          {guessesLine}
        </>
      )}
      {round.answerSave === "failed" ? (
        <>
          <Notice className="round-result__notice">Couldn&apos;t save your answer.</Notice>
          <Button variant="primary" size="lg" block autoFocus onClick={round.retryAnswer}>
            Try again
          </Button>
        </>
      ) : (
        <ContinueButton
          saving={round.answerSave === "saving"}
          waiting={!done}
          onClick={round.hasNextRound ? round.nextRound : round.showSummary}
        >
          {round.hasNextRound ? (
            <>
              Next round <NextIcon aria-hidden="true" />
            </>
          ) : (
            "See results"
          )}
        </ContinueButton>
      )}
    </div>
  );
}

/** The button that leaves the round. It shows a spinner while the answer is saving, and takes focus once it is ready, so Enter works again. */
function ContinueButton({
  saving,
  waiting,
  onClick,
  children,
}: {
  saving: boolean;
  /** The score animation is still playing. */
  waiting: boolean;
  onClick: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!saving && !waiting) {
      // The button is stuck in view already: scrolling to it would push the answers off a small screen.
      ref.current?.focus({ preventScroll: true });
    }
  }, [saving, waiting]);
  return (
    <Button
      ref={ref}
      variant="primary"
      size="lg"
      block
      className="round-result__continue"
      disabled={saving || waiting}
      aria-busy={saving}
      onClick={onClick}
    >
      <span className={saving ? "gg-btn__label--hidden" : undefined}>{children}</span>
      {saving && (
        <span className="gg-btn__overlay">
          <Spinner size="sm" />
        </span>
      )}
    </Button>
  );
}
