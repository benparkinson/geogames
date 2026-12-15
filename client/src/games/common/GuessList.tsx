import { useEffect, useRef, useState } from "react";
import { useDistanceUnit } from "../../settings/units";
import { compassPoint, formatDistance } from "./distance";
import { GuessClue, GuessState, foundAnswers } from "./guessReducer";
import { GuessRow, finishedRows, guessListRows } from "./guessRows";
import { BearingIcon, FoundIcon } from "../../ui/icons";
import { usePlaceLabel } from "../../i18n/placeLabels";
import { useMessages } from "../../i18n/useMessages";

/**
 * The round's guesses as a ruled list: found answers, and wrong guesses (struck through) with their clue and what they
 * cost, in guess order. Once the round
 * is over, every answer comes first and the wrong guesses follow.
 */
export default function GuessList({
  state,
  answerCount,
  allAnswers,
  showClues,
  freeGuesses = 0,
}: {
  state: GuessState;
  answerCount: number;
  allAnswers: string[];
  /** False in Hard mode, which hides the distance clues. */
  showClues: boolean;
  /** Easy's free wrong guesses: the first this many are marked "free" instead of "−1". */
  freeGuesses?: number;
}): React.JSX.Element {
  const m = useMessages().round.list;
  const rows = guessListRows(state, allAnswers, freeGuesses);
  // Answers already found on mount (a reload, a finished round) must not play the found animation.
  const [foundAtMount] = useState(() => foundAnswers(state));
  const rowsRef = useRef<HTMLOListElement>(null);
  // Keep the newest guess in view when the list scrolls: after a new guess, and when the list is resized (a hint or the
  // keyboard takes some of its room). A finished round doesn't scroll: its lists have no ref.
  useEffect(() => {
    const list = rowsRef.current;
    if (!list) {
      return;
    }
    const showNewest = () => {
      list.scrollTop = list.scrollHeight;
    };
    showNewest();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(showNewest);
    observer.observe(list);
    return () => observer.disconnect();
  }, [rows.length, state.over]);
  // With one answer there is nothing to count until a guess is made.
  if (rows.length === 0 && answerCount === 1) {
    return <></>;
  }
  const found = foundAnswers(state).length;

  const renderRow = (row: GuessRow, key: number) => (
    <li
      key={key}
      className="guess-list__row"
      data-kind={row.kind}
      data-outcome={row.kind === "missed" ? "missed" : undefined}
      data-fresh={row.kind === "found" && !foundAtMount.includes(row.text) ? "true" : undefined}
      data-testid={row.kind === "wrong" ? "wrong-guess" : undefined}
    >
      <RowBody row={row} showClues={showClues} />
    </li>
  );
  const renderGroup = (name: string, label: string, group: GuessRow[]) => (
    <ol className="guess-list__rows" aria-label={name}>
      <li className="guess-list__label gg-mono" aria-hidden="true">
        {label}
      </li>
      {group.map(renderRow)}
    </ol>
  );
  const groups = state.over ? finishedRows(state, allAnswers, freeGuesses) : null;

  return (
    <section
      className="guess-list"
      data-over={state.over ? "" : undefined}
      role="group"
      aria-label={m.label(found, answerCount)}
    >
      {groups ? (
        <>
          {renderGroup(m.answers, answerCount === 1 ? m.answer : m.answers, groups.answers)}
          {groups.wrong.length > 0 &&
            renderGroup(m.wrongGuesses, m.wrongGuessesCount(groups.wrong.length), groups.wrong)}
        </>
      ) : (
        rows.length > 0 && (
          <ol className="guess-list__rows" ref={rowsRef}>
            {rows.map(renderRow)}
          </ol>
        )
      )}
    </section>
  );
}

function RowBody({ row, showClues }: { row: GuessRow; showClues: boolean }): React.JSX.Element {
  const m = useMessages().round.list;
  const label = usePlaceLabel();
  switch (row.kind) {
    case "found":
      return (
        <>
          <span className="guess-list__name">{label(row.text)}</span>
          <span className="guess-list__note gg-mono">
            <FoundIcon aria-hidden="true" /> {m.found}
          </span>
        </>
      );
    case "wrong":
      return (
        <>
          <span className="guess-list__name">{label(row.text)}</span>
          {showClues && row.clue && <ClueBadge clue={row.clue} />}
          <span className="guess-list__cost gg-mono" data-cost={row.free ? "free" : "scored"}>
            {row.free ? (
              m.free
            ) : (
              <>
                −1<span className="gg-visually-hidden">{` ${m.point}`}</span>
              </>
            )}
          </span>
        </>
      );
    case "missed":
      return (
        <>
          <span className="guess-list__name">{label(row.text)}</span>
          <span className="guess-list__note gg-mono">
            {m.missed}
            <span className="gg-visually-hidden">{` ${m.revealed}`}</span>
          </span>
        </>
      );
  }
}

/** The distance and an arrow towards the answer. */
function ClueBadge({ clue }: { clue: GuessClue }): React.JSX.Element {
  const m = useMessages();
  const [unit] = useDistanceUnit();
  const distance = formatDistance(clue.km, unit, m.common.locale);
  return (
    <span className="guess-list__clue">
      {distance} <BearingIcon aria-hidden="true" style={{ transform: `rotate(${clue.bearing}deg)` }} />
      <span className="gg-visually-hidden">{` ${distance} ${m.round.compass[compassPoint(clue.bearing)]}`}</span>
    </span>
  );
}
