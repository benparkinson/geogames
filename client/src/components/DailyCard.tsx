import Link from "next/link";
import { localDateString, useDailyChallenge } from "../api/daily";
import type { Difficulty } from "../api/types";
import { formatCountdown, secondsToNextDaily } from "../daily/countdown";
import { useDailyStanding } from "../daily/DailyComparison";
import { useHasPlayedDaily } from "../daily/dailyPlayed";
import { entryFor, useDailyEntry } from "../daily/dailyStorage";
import type { DailyResult } from "../daily/dailyStorage";
import { useNowSeconds } from "../daily/useNowSeconds";
import { useMessages } from "../i18n/useMessages";
import ScoreHead from "../games/common/ScoreHead";
import { buttonClass, StatusLine } from "../ui";
import { NextIcon } from "../ui/icons";
import DailyPreview from "./DailyPreview";
import Ticket, { ticketDate } from "./Ticket";

/**
 * The home page's daily challenge, as a ticket: today's date, then either the way in (start or continue, and the
 * time left) or, once it is finished, the score and the time to the next one. The date comes from the clock, so the
 * card rolls over at midnight.
 */
export default function DailyCard(): React.JSX.Element {
  const messages = useMessages();
  const m = messages.dailyCard;
  const nowSeconds = useNowSeconds();
  const now = nowSeconds === null ? null : new Date(nowSeconds * 1000);
  const today = now === null ? null : localDateString(now);
  const todaysDaily = entryFor(useDailyEntry(), today);
  const challenge = useDailyChallenge(today, useHasPlayedDaily());
  const result = todaysDaily?.result;
  const countdown = (label: string) =>
    now !== null && (
      <StatusLine data-countdown>
        {label} {formatCountdown(secondsToNextDaily(now))}
      </StatusLine>
    );

  return (
    <Ticket meta={now === null ? null : ticketDate(now, messages.date)}>
      {todaysDaily && result ? (
        <>
          <PlayedScore date={todaysDaily.date} difficulty={todaysDaily.difficulty} result={result} />
          {challenge.data && <DailyPreview gameTypes={challenge.data.gameTypes} points={result.points} />}
          <div className="gg-ticket__footer">
            {countdown(m.nextIn)}
            <Link href="/daily" className={buttonClass({ variant: "secondary" })}>
              {m.seeAnswers}
            </Link>
          </div>
        </>
      ) : (
        <>
          <h2 className="gg-ticket__heading">{m.heading}</h2>
          <p className="gg-ticket__text">{m.text}</p>
          {challenge.data && <DailyPreview gameTypes={challenge.data.gameTypes} />}
          <Link
            href="/daily"
            className={buttonClass({ variant: "primary", block: true, arrow: true, className: "gg-ticket__action" })}
          >
            <span className="gg-btn__label">{todaysDaily ? m.continue : m.play}</span>
            <NextIcon aria-hidden="true" />
          </Link>
          {countdown(m.endsIn)}
        </>
      )}
    </Ticket>
  );
}

/** The finished daily's score, with where it stands among today's players once enough have finished. */
function PlayedScore({
  date,
  difficulty,
  result,
}: {
  date: string;
  difficulty: Difficulty;
  result: DailyResult;
}): React.JSX.Element {
  const m = useMessages().dailyCard;
  const standing = useDailyStanding(date, difficulty, result.score);
  return (
    <ScoreHead
      score={result.score}
      maxScore={result.maxScore}
      tag={standing && { highlight: m.topPercent(standing.topPercent), rest: m.today }}
    />
  );
}
