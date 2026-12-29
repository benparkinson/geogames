import { useMessages } from "../../i18n/useMessages";
import type { SummaryRowView } from "./summaryView";

/** A count for the wide table; a zero is a muted dash. */
export function count(n: number): React.ReactNode {
  return n > 0 ? n : <span className="gg-summary__zero">–</span>;
}

/** One round of the summary: its number, answers, a note and its points. A button that opens the round. */
export default function SummaryRow({
  row,
  index,
  mixed,
  onOpen,
}: {
  row: SummaryRowView;
  index: number;
  /** A mixed game names each round's type; a game of one type names it once, at the top. */
  mixed: boolean;
  onOpen: () => void;
}): React.JSX.Element {
  const m = useMessages().summary;
  return (
    <button type="button" className="gg-summary__row" onClick={onOpen} data-outcome={row.outcome ?? "missed"}>
      <span className="gg-summary__no gg-mono">{String(index + 1).padStart(2, "0")}</span>
      <span className="gg-summary__answers">
        {mixed && <span className="gg-summary__type gg-text-muted">{row.label}</span>}
        <span className="gg-summary__names">
          {row.answers.map((name, i) => (
            <span key={name}>
              {i > 0 && " · "}
              {row.missed.includes(name) ? (
                <span data-outcome="missed">
                  {name}
                  <span className="gg-visually-hidden">{` ${m.notFound}`}</span>
                </span>
              ) : (
                name
              )}
            </span>
          ))}
        </span>
        {row.note && <span className="gg-summary__note gg-text-muted">{row.note}</span>}
      </span>
      <span className="gg-summary__hints gg-summary__wide-only gg-mono" aria-hidden="true">
        {count(row.hintsUsed)}
      </span>
      <span className="gg-summary__wrong gg-summary__wide-only gg-mono" aria-hidden="true">
        {count(row.wrongGuesses)}
      </span>
      <span className="gg-summary__points gg-mono">{row.points}</span>
    </button>
  );
}
