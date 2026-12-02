import SummaryRow, { count } from "./SummaryRow";
import type { GameSummaryView } from "./summaryView";

/** The round table: a header row, a button per round and the total. */
export default function RoundTable({
  summary,
  onOpenRound,
}: {
  summary: GameSummaryView;
  onOpenRound: (round: number) => void;
}): React.JSX.Element {
  const wrongTotal = summary.rows.reduce((sum, row) => sum + row.wrongGuesses, 0);
  return (
    <div className="gg-summary__list" data-mixed={summary.mixed ? "" : undefined}>
      <h2 className="gg-summary__table-heading">Round by round</h2>
      <div className="gg-summary__row gg-summary__row--head gg-mono" aria-hidden="true">
        <span>No.</span>
        {summary.mixed && <span className="gg-summary__wide-only">Game</span>}
        <span>Answers</span>
        <span className="gg-summary__wide-only">Hints</span>
        <span className="gg-summary__wide-only">Wrong guesses</span>
        <span className="gg-summary__points gg-summary__compact-only">Pts</span>
        <span className="gg-summary__points gg-summary__wide-only">Points</span>
      </div>
      {summary.rows.map((row, i) => (
        <SummaryRow key={i} row={row} index={i} mixed={summary.mixed} onOpen={() => onOpenRound(i)} />
      ))}
      <div className="gg-summary__row gg-summary__row--total">
        <span />
        {summary.mixed && <span className="gg-summary__wide-only" />}
        <span>Total</span>
        <span className="gg-summary__hints gg-summary__wide-only gg-mono" aria-hidden="true">
          {count(summary.hintsUsed)}
        </span>
        <span className="gg-summary__wrong gg-summary__wide-only gg-mono" aria-hidden="true">
          {count(wrongTotal)}
        </span>
        <span className="gg-summary__points gg-mono">{summary.score}</span>
      </div>
    </div>
  );
}
