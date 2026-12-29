import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, Notice, Spinner } from "../../ui";
import { usePlaceLabel } from "../../i18n/placeLabels";
import { useMessages } from "../../i18n/useMessages";
import { Round } from "./Model";
import RoundTokens from "./RoundTokens";
import type { RoundView } from "./roundView";
import { freeGuesses, HINT_COST, WRONG_GUESS_COST } from "./scoring";
import { NextIcon, WrongIcon } from "../../ui/icons";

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

/** One thing that flies into the score box: its slot, the points it adds, and its group if it is a token. */
interface Flight {
  slot: Element;
  gain: number;
  token?: "hint" | "life";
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
  const m = useMessages().round;
  const label = usePlaceLabel();
  const { result, outcome, points } = view;
  const solved = result === "correct";
  const free = freeGuesses(round.difficulty);
  const lives = Math.max(0, round.guessLimit - free);
  const hintsLeft = Math.max(0, round.hintCount - view.hintsUsed);
  const livesLeft = Math.max(0, lives - Math.max(0, view.wrongGuesses - free));
  // The answer flies first, then every hint and life left: the answer is worth the rest of the points.
  const answerGain = Math.max(0, points - HINT_COST * hintsLeft - WRONG_GUESS_COST * livesLeft);
  const flightCount = solved ? (answerGain > 0 ? 1 : 0) + hintsLeft + livesLeft : 0;
  // Whether this panel plays the animation is decided once, when it appears.
  const [playing] = useState(() => animate && flightCount > 0 && !prefersReducedMotion());
  const [shown, setShown] = useState(playing ? 0 : points);
  const [done, setDone] = useState(!playing);
  // The tokens that have taken off, and the points that have landed from each group.
  const allBanked = { hint: solved ? hintsLeft : 0, life: solved ? livesLeft : 0 };
  const allTagged = { hint: allBanked.hint * HINT_COST, life: allBanked.life * WRONG_GUESS_COST };
  const none = { hint: 0, life: 0 };
  const [banked, setBanked] = useState(playing ? none : allBanked);
  const [tagged, setTagged] = useState(playing ? none : allTagged);
  // Whether the banner shows the answer's points: once they have landed.
  const [answerTagged, setAnswerTagged] = useState(!playing);
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const check = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!playing || !stage.current || !box.current) return;
    const root = stage.current;
    const scoreBox = box.current;
    const slots = (kind: string) => Array.from(root.querySelectorAll(`.gg-token[data-kind="${kind}"]`));
    const flights: Flight[] = [
      ...(check.current && answerGain > 0 ? [{ slot: check.current, gain: answerGain }] : []),
      ...slots("hint")
        .slice(0, hintsLeft)
        .map((slot) => ({ slot, gain: HINT_COST, token: "hint" as const })),
      ...slots("life")
        .slice(0, livesLeft)
        .map((slot) => ({ slot, gain: WRONG_GUESS_COST, token: "life" as const })),
    ];
    const tokenCount = flights.filter((flight) => flight.token).length;
    const timers: number[] = [];
    // Everything the animation adds to the stage (flyers and gain labels), so that skipping and unmounting remove it.
    const added: HTMLElement[] = [];
    let finished = false;
    const skip = () => {
      if (finished) return;
      finished = true;
      timers.forEach(window.clearTimeout);
      added.forEach((element) => element.remove());
      setBanked(allBanked);
      setTagged(allTagged);
      setAnswerTagged(true);
      setShown(points);
      setDone(true);
    };
    // A tap anywhere in the panel skips. It can't be only on the result: the disabled Next button lets taps through
    // (`pointer-events: none`) to whatever is behind it, and a finished round's result has no box of its own.
    const tapArea = root.closest(".game-panel") ?? root.parentElement!;
    tapArea.addEventListener("click", skip);
    const flightMs = durationToken("--gg-duration-fly", 450);
    const stepMs = durationToken("--gg-duration-fly-step", 300);
    const pauseMs = durationToken("--gg-duration-fly-pause", 500);
    const gainMs = durationToken("--gg-duration-gain", 1100);
    // The answer is a phase of its own: the tokens wait for it to land, and then a pause.
    const answerFirst = flights.length > tokenCount;
    const tokensStart = answerFirst ? flightMs + pauseMs : 0;
    /** The "+N" that rises from the score box as a flight lands in it. */
    const showGain = (flight: Flight) => {
      const label = document.createElement("span");
      label.className = "round-result__gain gg-mono";
      if (!flight.token) label.setAttribute("data-kind", "answer");
      label.textContent = `+${flight.gain}`;
      root.append(label);
      added.push(label);
      if (typeof label.animate === "function") {
        label.animate(
          [
            { transform: "translateY(0)", opacity: 0 },
            { opacity: 1, offset: 0.15 },
            { opacity: 1, offset: 0.7 },
            { transform: "translateY(-32px)", opacity: 0 },
          ],
          { duration: gainMs, fill: "forwards" },
        );
      }
      timers.push(window.setTimeout(() => label.remove(), gainMs));
    };
    let total = 0;
    flights.forEach((flight, i) => {
      const takeOff = flight.token ? tokensStart + (answerFirst ? i - 1 : i) * stepMs : 0;
      timers.push(
        window.setTimeout(() => {
          // Measured now, so the flight lands in the box at any width.
          const stageRect = root.getBoundingClientRect();
          const boxRect = scoreBox.getBoundingClientRect();
          const rect = flight.slot.getBoundingClientRect();
          const group = flight.token;
          if (group) setBanked((counts) => ({ ...counts, [group]: counts[group] + 1 }));
          const flyer = document.createElement("span");
          flyer.className = "round-result__flyer";
          flyer.style.left = `${rect.left - stageRect.left}px`;
          flyer.style.top = `${rect.top - stageRect.top}px`;
          flyer.style.width = `${rect.width}px`;
          flyer.style.height = `${rect.height}px`;
          const icon = flight.slot.cloneNode(true) as Element;
          if (flight.token) {
            icon.setAttribute("data-state", "unused");
          } else {
            icon.setAttribute("class", "round-result__flyer-check");
          }
          flyer.append(icon);
          root.append(flyer);
          added.push(flyer);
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
              showGain(flight);
              total += flight.gain;
              if (group) setTagged((sums) => ({ ...sums, [group]: sums[group] + flight.gain }));
              else setAnswerTagged(true);
              if (i === flights.length - 1) {
                finished = true;
                setShown(points);
                setDone(true);
              } else {
                setShown(total);
              }
            }, flightMs),
          );
        }, takeOff),
      );
    });
    return () => {
      tapArea.removeEventListener("click", skip);
      timers.forEach(window.clearTimeout);
      added.forEach((element) => element.remove());
      setBanked(none);
      setTagged(none);
      setAnswerTagged(false);
    };
    // A finished round's view doesn't change, so this runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A finished round always has both; the types allow null for a round still being played.
  const outcomeAttr = outcome ?? undefined;

  return (
    <div className="round-result">
      <div className="round-result__banner" data-outcome={outcomeAttr} data-result={result ?? undefined}>
        {solved ? (
          <>
            <span ref={check} aria-hidden="true">
              ✓
            </span>{" "}
            <span>{m.result.correct}</span>
            {answerTagged && answerGain > 0 && (
              <>
                {" "}
                <span className="round-result__answer-tag gg-mono">+{answerGain}</span>
              </>
            )}
          </>
        ) : (
          <>
            <span aria-hidden="true">× </span>
            {result === "outOfGuesses" ? m.result.outOfGuesses : m.result.revealed}
          </>
        )}
      </div>
      {!solved && <p className="round-result__lead">{m.result.answerWas}</p>}
      <p className="round-result__answers" role="group" aria-label={m.list.label(view.answersFound, view.answerCount)}>
        {answers.map(label).join(", ")}
      </p>
      {wrongGuesses.length > 0 && (
        <div className="round-result__guesses">
          {!solved && <span>{m.result.yourGuesses}</span>}
          <ul aria-label={m.list.wrongGuesses}>
            {wrongGuesses.map((guess, index) => (
              <li key={index}>
                <WrongIcon aria-hidden="true" /> {label(guess)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div ref={stage} className="round-result__stage">
        <RoundTokens
          hintCount={round.hintCount}
          hintsUsed={view.hintsUsed}
          guessLimit={round.guessLimit}
          wrongGuesses={view.wrongGuesses}
          difficulty={round.difficulty}
          finished
          earned={solved}
          hintsBanked={banked.hint}
          livesBanked={banked.life}
          hintsTag={tagged.hint > 0 ? tagged.hint : undefined}
          livesTag={tagged.life > 0 ? tagged.life : undefined}
        />
        <div ref={box} className="round-result__score" data-outcome={outcomeAttr} role="status" aria-live="polite">
          <span>{m.result.score}</span>
          <span key={shown} className="round-result__count gg-mono" data-testid="round-score">
            {shown}
          </span>
        </div>
      </div>
      {round.answerSave === "failed" ? (
        <>
          <Notice className="round-result__notice">{m.result.saveFailed}</Notice>
          <Button variant="primary" size="lg" block autoFocus onClick={round.retryAnswer}>
            {m.result.tryAgain}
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
              {m.result.next} <NextIcon aria-hidden="true" />
            </>
          ) : (
            m.result.seeResults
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
