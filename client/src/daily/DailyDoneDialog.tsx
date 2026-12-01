import type { Difficulty } from "../api/types";
import ScoreHead from "../games/common/ScoreHead";
import type { SummaryRowView } from "../games/common/summaryView";
import { findGameModule } from "../games/registry";
import { Button, Dialog } from "../ui";
import DailyComparison, { useDailyStanding } from "./DailyComparison";
import NextDaily from "./NextDaily";
import ShareButton from "./ShareButton";

/**
 * The sheet shown once over a finished daily: the score, the five rounds as tiles (icon and points; the game's
 * name is for screen readers only), the day's histogram and the share button. "See answers" just closes it.
 */
export default function DailyDoneDialog({
  date,
  difficulty,
  score,
  maxScore,
  rows,
  share,
  onClose,
}: {
  date: string;
  difficulty: Difficulty;
  score: number;
  maxScore: number;
  rows: SummaryRowView[];
  share: string | null;
  onClose: () => void;
}): React.JSX.Element {
  const standing = useDailyStanding(date, difficulty, score);
  return (
    <Dialog title="Daily done" variant="sheet" onClose={onClose}>
      <div className="gg-daily-done">
        <ScoreHead
          score={score}
          maxScore={maxScore}
          tag={standing && { highlight: `Top ${standing.topPercent}%`, rest: "today" }}
        />
        <ol className="gg-daily-tiles">
          {rows.map((row, i) => {
            const Icon = findGameModule(row.type)?.Icon;
            return (
              <li key={i}>
                {Icon && <Icon aria-hidden="true" />}
                <span className="gg-visually-hidden">
                  {row.label}, {row.points} points
                </span>
                <span className="gg-mono" aria-hidden="true">
                  {row.points}
                </span>
              </li>
            );
          })}
        </ol>
        <DailyComparison date={date} difficulty={difficulty} score={score} height={60} />
        <div className="gg-daily-done__actions">
          {share !== null && <ShareButton text={share} label="Share result" />}
          <Button variant="secondary" onClick={onClose}>
            See answers
          </Button>
        </div>
        <NextDaily date={date} />
      </div>
    </Dialog>
  );
}
