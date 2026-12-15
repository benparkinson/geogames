import { useId } from "react";
import { useMessages } from "../i18n/useMessages";
import type { ChallengeEntry } from "../api/types";

/**
 * A challenge's leaderboard. `yours` is the player's own row when it is below `entries`, shown after a gap.
 * `topLabel` names the first row. `pendingYou` adds an empty row for a player who hasn't played yet.
 */
export default function Leaderboard({
  entries,
  yours,
  topLabel,
  entryCount,
  pendingYou = false,
}: {
  entries: ChallengeEntry[];
  yours?: ChallengeEntry | null;
  topLabel?: string;
  /** The players in the leaderboard, which can be more than the rows shown. */
  entryCount?: number;
  pendingYou?: boolean;
}): React.JSX.Element {
  const m = useMessages().challenge;
  const headingId = useId();
  const count = entryCount ?? entries.length + (yours ? 1 : 0);
  const rows = yours ? [...entries, yours] : entries;
  return (
    <section className="gg-leaderboard">
      <div className="gg-leaderboard__head">
        <h2 id={headingId} className="gg-leaderboard__heading">
          {m.leaderboard}
        </h2>
        {count > 0 && (
          <span className="gg-leaderboard__count gg-mono">
            {count} {count === 1 ? m.player : m.players}
          </span>
        )}
      </div>
      <ol className="gg-leaderboard__list" aria-labelledby={headingId}>
        {rows.map((entry, i) => (
          <li
            key={entry.rank}
            className="gg-leaderboard__row"
            data-you={entry.you || undefined}
            data-gap={(!!yours && i === entries.length) || undefined}
          >
            <span className="gg-leaderboard__rank gg-mono">{entry.rank}</span>{" "}
            <span className="gg-leaderboard__initials" data-anonymous={!entry.initials || undefined}>
              {entry.initials ?? m.anonymous}
              {entry.you && <span className="gg-leaderboard__you"> {m.youTag}</span>}
            </span>{" "}
            {i === 0 && topLabel && <span className="gg-leaderboard__note">{topLabel}</span>}{" "}
            <span className="gg-leaderboard__score gg-mono">{entry.score}</span>
          </li>
        ))}
        {pendingYou && (
          <li className="gg-leaderboard__row" data-pending>
            <span className="gg-leaderboard__rank gg-mono">–</span>{" "}
            <span className="gg-leaderboard__initials">{m.you}</span>{" "}
            <span className="gg-leaderboard__score gg-mono">–</span>
          </li>
        )}
      </ol>
    </section>
  );
}
