import { AnswerState, UNANSWERED } from "./Model";
import { RoundOutcome } from "./outcome";
import { useMessages } from "../../i18n/useMessages";
import { RESULT_ICONS } from "./resultIcons";
import { roundResultKind } from "./roundView";

export default function RoundProgress({
  states,
  points,
  outcomes,
  currentRound,
  goToRound,
}: {
  states: AnswerState[];
  /** The points of each round, in the same order as `states`. */
  points: number[];
  /** How each round ended (see `roundOutcome`), null while unanswered, in the same order as `states`. */
  outcomes: (RoundOutcome | null)[];
  currentRound: number;
  goToRound: (round: number) => void;
}): React.JSX.Element {
  const m = useMessages().round.progress;
  const firstUnanswered = states.findIndex((s) => s === UNANSWERED);

  function canVisit(i: number): boolean {
    return i === currentRound || states[i] !== UNANSWERED || i === firstUnanswered;
  }

  function describe(i: number): string {
    const n = i + 1;
    if (i === currentRound) return m.current(n);
    if (outcomes[i] == null) return m.notPlayed(n);
    return m.played(n, m[roundResultKind(states[i])], points[i]);
  }

  return (
    <nav aria-label={m.label} className="round-progress">
      {states.map((state, i) => {
        const label = describe(i);
        const visitable = canVisit(i);
        const outcome = outcomes[i];
        // A number always means a round, an icon always means how a finished round ended.
        const result = outcome == null ? null : roundResultKind(state);
        const ResultIcon = result && RESULT_ICONS[result];
        return (
          <span key={i} title={visitable ? undefined : m.finishFirst(i)}>
            <button
              type="button"
              className="round-dot"
              data-outcome={outcome ?? undefined}
              data-result={result ?? undefined}
              aria-label={label}
              title={visitable ? label : undefined}
              aria-current={i === currentRound ? "step" : undefined}
              disabled={!visitable}
              onClick={() => goToRound(i)}
            >
              {ResultIcon ? <ResultIcon aria-hidden="true" /> : i + 1}
            </button>
          </span>
        );
      })}
    </nav>
  );
}
