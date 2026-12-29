import Link from "next/link";
import type { Difficulty } from "../api/types";
import { useMessages } from "../i18n/useMessages";
import PageShell from "../components/PageShell";
import { ticketDate } from "../components/Ticket";
import { difficultyLabel } from "../games/common/difficultyLabel";
import RoundTable from "../games/common/RoundTable";
import ScoreHead from "../games/common/ScoreHead";
import type { GameSummaryView } from "../games/common/summaryView";
import { buttonClass } from "../ui";
import { DailyIcon } from "../ui/icons";
import DailyComparison, { useDailyStanding } from "./DailyComparison";
import NextDaily from "./NextDaily";
import ShareButton from "./ShareButton";

/**
 * The daily page of a finished daily: the date strip, the score with its standing, the histogram, share and free
 * play, the countdown and the round table. `rounds` is missing when the game is gone from the server: the page then
 * has no round table.
 */
export default function DailyResults({
  date,
  difficulty,
  score,
  maxScore,
  share,
  rounds,
}: {
  date: string;
  difficulty: Difficulty;
  score: number;
  maxScore: number;
  share: string | null;
  rounds?: { summary: GameSummaryView; onOpenRound: (round: number) => void };
}): React.JSX.Element {
  const messages = useMessages();
  const m = messages.daily;
  const standing = useDailyStanding(date, difficulty, score);
  // The date of the finished game, from its stored `YYYY-MM-DD`.
  const [year, month, day] = date.split("-").map(Number);
  const difficultyNote = difficultyLabel(difficulty, messages);
  return (
    <PageShell kofi layout="results">
      <div className="gg-results gg-daily-results">
        <h1 className="gg-daily-strip">
          <span className="gg-daily-strip__label">
            <DailyIcon aria-hidden="true" /> {m.challenge}
          </span>
          <span className="gg-mono">{ticketDate(new Date(year, month - 1, day), messages.date)}</span>
        </h1>
        <div className="gg-results__side">
          <ScoreHead
            score={score}
            maxScore={maxScore}
            tag={
              standing && {
                highlight: messages.dailyCard.topPercent(standing.topPercent),
                rest: messages.dailyCard.today,
              }
            }
          />
          {difficultyNote.length > 0 && (
            <p className="gg-results__difficulty gg-text-muted">{difficultyNote.join(" · ")}</p>
          )}
          <DailyComparison date={date} difficulty={difficulty} score={score} height={90} />
          <div className="gg-results__actions">
            {share !== null && <ShareButton text={share} label={m.shareResult} />}
            <Link href="/#free-play" className={buttonClass({ variant: "secondary" })}>
              {m.freePlay}
            </Link>
          </div>
          <NextDaily date={date} />
        </div>
        {rounds && (
          <div className="gg-results__rounds">
            <RoundTable summary={{ ...rounds.summary, mixed: true }} onOpenRound={rounds.onOpenRound} />
          </div>
        )}
      </div>
    </PageShell>
  );
}
