import SummaryRow from "./SummaryRow";
import type { GameSummaryView } from "./summaryView";

/** The round table: a header row, a button per round and the total. */
export default function RoundTable({
  summary,
  onOpenRound,
}: {
  summary: GameSummaryView;
  onOpenRound: (round: number) => void;
}): React.JSX.Element {
  return (
    <div className="gg-summary__list">
      <h2 className="gg-summary__table-heading">Round by round</h2>
      <div className="gg-summary__row gg-summary__row--head gg-mono" aria-hidden="true">
        <span>No.</span>
        <span>Answers</span>
        <span className="gg-summary__points">Pts</span>
      </div>
      {summary.rows.map((row, i) => (
        <SummaryRow key={i} row={row} index={i} mixed={summary.mixed} onOpen={() => onOpenRound(i)} />
      ))}
      <div className="gg-summary__row gg-summary__row--total">
        <span />
        <span>Total</span>
        <span className="gg-summary__points gg-mono">{summary.score}</span>
      </div>
    </div>
  );
}
