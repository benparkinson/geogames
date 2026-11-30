import { useId } from "react";
import type { ChallengeEntry } from "../api/types";

/**
 * A challenge's leaderboard. `yours` is the player's own row when it is below `entries`, shown after a gap.
 * `topLabel` names the first row.
 */
export default function Leaderboard({
  entries,
  yours,
  topLabel,
}: {
  entries: ChallengeEntry[];
  yours?: ChallengeEntry | null;
  topLabel?: string;
}): React.JSX.Element {
  const headingId = useId();
  const rows = yours ? [...entries, yours] : entries;
  return (
    <section className="gg-leaderboard">
      <h2 id={headingId} className="gg-leaderboard__heading gg-mono">
        Leaderboard
      </h2>
      <ol className="gg-leaderboard__list gg-mono" aria-labelledby={headingId}>
        {rows.map((entry, i) => (
          <li
            key={entry.rank}
            className="gg-leaderboard__row"
            data-you={entry.you || undefined}
            data-gap={(!!yours && i === entries.length) || undefined}
          >
            <span className="gg-leaderboard__rank">{entry.rank}</span>{" "}
            <span className="gg-leaderboard__initials">{entry.initials ?? "???"}</span>{" "}
            {entry.you && <span className="gg-leaderboard__note">You</span>}
            {i === 0 && topLabel && <span className="gg-leaderboard__note">{topLabel}</span>}{" "}
            <span className="gg-leaderboard__score">{entry.score}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
