import { useMessages } from "../i18n/useMessages";
import { findGameModule } from "../games/registry";

/**
 * One icon per round of today's daily, named for screen readers only, with the round's points under it once
 * `points` are given. Shows nothing if a type is unknown to this version of the site (a newer server), rather
 * than a row with a gap.
 */
export default function DailyPreview({
  gameTypes,
  points,
}: {
  gameTypes: string[];
  points?: number[];
}): React.JSX.Element | null {
  const m = useMessages().dailyCard;
  const modules = gameTypes.map(findGameModule);
  if (modules.length === 0 || modules.some((module) => module === undefined)) return null;
  return (
    <ol className="gg-ticket__rounds" aria-label={points ? m.pointsPerPuzzle : m.todaysGames}>
      {modules.map((module, index) => {
        const { Icon, title } = module!;
        return (
          <li key={index}>
            <span className="gg-ticket__round-icon" role="img" aria-label={title}>
              <Icon aria-hidden="true" />
            </span>
            {points && <span className="gg-mono">{points[index]}</span>}
          </li>
        );
      })}
    </ol>
  );
}
