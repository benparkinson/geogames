import { useMessages } from "../../i18n/useMessages";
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
  const m = useMessages().summary;
  const wrongTotal = summary.rows.reduce((sum, row) => sum + row.wrongGuesses, 0);
  return (
    <div className="gg-summary__list" data-mixed={summary.mixed ? "" : undefined}>
      <h2 className="gg-summary__table-heading">{m.roundByRound}</h2>
      <div className="gg-summary__row gg-summary__row--head gg-mono" aria-hidden="true">
        <span>{m.no}</span>
        {summary.mixed && <span className="gg-summary__wide-only">{m.game}</span>}
        <span>{m.answers}</span>
        <span className="gg-summary__wide-only">{m.hints}</span>
        <span className="gg-summary__wide-only">{m.wrongGuesses}</span>
        <span className="gg-summary__points gg-summary__compact-only">{m.pts}</span>
        <span className="gg-summary__points gg-summary__wide-only">{m.points}</span>
      </div>
      {summary.rows.map((row, i) => (
        <SummaryRow key={i} row={row} index={i} mixed={summary.mixed} onOpen={() => onOpenRound(i)} />
      ))}
      <div className="gg-summary__row gg-summary__row--total">
        <span />
        {summary.mixed && <span className="gg-summary__wide-only" />}
        <span>{m.total}</span>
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
