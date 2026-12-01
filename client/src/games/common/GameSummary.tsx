import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonClass, Spinner } from "../../ui";
import KofiBadge from "../../components/KofiBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import { useQueries } from "@tanstack/react-query";
import { roundQuery, useCreateGame } from "../../api/games";
import { creationErrorMessage } from "../../api/http";
import { RANDOM_OPTION } from "../registry";
import { GAME_NAMES } from "../names";
import { summariseGame } from "./summaryView";
import { DIFFICULTY_LABEL } from "./difficultyLabel";
import DailyComparison from "../../daily/DailyComparison";
import ShareButton from "../../daily/ShareButton";
import { entryFor, useDailyEntry, type DailyInfo } from "../../daily/dailyStorage";
import { useDailyShareText } from "../../daily/useDailyShareText";
import { useToday } from "../../daily/useToday";
import PageShell from "../../components/PageShell";
import SummaryRow from "./SummaryRow";
import ScoreHead from "./ScoreHead";
import type { GameSummaryView } from "./summaryView";
import { ordinal } from "../../challenge/shareText";
import type { ChallengeTableResponse } from "../../api/types";
import ChallengeShare from "../../challenge/ChallengeShare";
import { recordChallengePlayed, useChallengeScore } from "../../challenge/challengeStorage";
import InitialsForm from "../../challenge/InitialsForm";
import Leaderboard from "../../challenge/Leaderboard";
import { useChallengeTable, useCreateChallenge } from "../../api/challenges";
import { FINISHED } from "./Model";

/** The tag under the big score: where the player stands in the game's league. */
function leagueTag(
  table: ChallengeTableResponse | undefined,
  perfect: boolean,
): { highlight: string; rest?: string } | null {
  const own = table && (table.entries.find((e) => e.you) ?? table.yours);
  if (table && own) {
    return table.entryCount <= 1
      ? { highlight: "First to finish", rest: "these rounds" }
      : { highlight: `${ordinal(own.rank)} of ${table.entryCount}`, rest: "on this game" };
  }
  return perfect ? { highlight: "Perfect game" } : null;
}

/** The round table: a header row, a button per round and the total. */
function RoundTable({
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

export default function GameSummary({
  gameId,
  totalRoundCount,
  onOpenRound,
  daily,
}: {
  gameId: string;
  totalRoundCount: number;
  onOpenRound: (round: number) => void;
  /** Set for a daily challenge: the buttons share the result instead of starting the same game again. */
  daily?: DailyInfo;
}): React.JSX.Element {
  const results = useQueries({
    queries: Array.from({ length: totalRoundCount }, (_v, i) => roundQuery(gameId, i)),
  });
  const { createGame, isLoading: creating, error: createError } = useCreateGame();

  const all = results.flatMap((r) => (r.data ? [r.data] : []));
  // Called before the early return below: a hook can't be skipped.
  const share = useDailyShareText(daily, all[0]);
  const friend = useChallengeScore(gameId);
  const today = useToday();
  const todaysDaily = entryFor(useDailyEntry(), today);
  const freePlayFinished = !daily && all[0]?.gameResult.gameState === FINISHED;
  // The table exists once this game has made its challenge (ChallengeShare shares this request), and from the
  // start in a game that came from one.
  const challenge = useCreateChallenge(gameId, freePlayFinished);
  const { data: table } = useChallengeTable(gameId, freePlayFinished && (!!challenge.data || friend !== null));
  // Remember the challenge as played, so that opening its link again shows this result instead of Play.
  useEffect(() => {
    const own = table && (table.yours ?? table.entries.find((e) => e.you));
    if (own) recordChallengePlayed({ challengeId: table.challengeId, score: own.score, maxScore: table.maxScore });
  }, [table]);

  if (all.length < totalRoundCount) {
    return <LoadingSpinner fullPage className="page-bg" />;
  }

  const summary = summariseGame(all);
  const { score, maxScore, heading, gameTitle } = summary;
  const gameType = summary.playAgainType;
  const difficultyNote = DIFFICULTY_LABEL[summary.difficulty];
  // A daily that was started but not finished still counts as not done.
  const offerDaily = freePlayFinished && today !== null && !todaysDaily?.result;
  const createErrorNotice = !!createError && (
    <div className="gg-summary__error gg-text-danger" role="alert">
      {creationErrorMessage(createError, "Couldn't start a new game. Try again.")}
    </div>
  );

  if (!daily) {
    // The only player so far: the initials come before there is a league worth showing.
    const initialsOnly = !!table?.canEnterInitials && table.entryCount <= 1;
    return (
      <PageShell topBarEnd={<ResultsNav />}>
        <div className="gg-results">
          <ScoreHead
            title={gameTitle ?? GAME_NAMES.RANDOM}
            score={score}
            maxScore={maxScore}
            tag={leagueTag(table, heading === "perfect")}
          />
          {difficultyNote.length > 0 && (
            <p className="gg-results__difficulty gg-text-muted">{difficultyNote.join(" · ")}</p>
          )}
          <dl className="gg-results__stats">
            <div>
              <dt>Perfect rounds</dt>
              <dd className="gg-mono">
                {summary.perfectRounds} of {summary.rows.length}
              </dd>
            </div>
            <div>
              <dt>Hints used</dt>
              <dd className="gg-mono">{summary.hintsUsed}</dd>
            </div>
          </dl>

          <div className="gg-results__actions">
            {createErrorNotice}
            {freePlayFinished && <ChallengeShare gameId={gameId} round={all[0]} gameTitle={gameTitle} />}
            <Button
              variant="secondary"
              onClick={() => createGame(gameType, totalRoundCount, all[0].difficulty)}
              disabled={creating}
            >
              {creating ? <Spinner size="sm" /> : "Play another"}
            </Button>
          </div>
          {freePlayFinished && (
            <p className="gg-results__caption gg-text-muted">
              Sends your score with a link so friends can play these same rounds and join the league.
            </p>
          )}
          {offerDaily && (
            <p className="gg-results__daily">
              <Link href="/daily">Play today&apos;s daily</Link>
            </p>
          )}

          {table?.canEnterInitials && <InitialsForm gameId={gameId} />}
          {table && !initialsOnly && (
            <Leaderboard entries={table.entries} yours={table.yours} entryCount={table.entryCount} />
          )}

          <RoundTable summary={summary} onOpenRound={onOpenRound} />
        </div>
      </PageShell>
    );
  }

  const meta = [`Daily ${daily.date}`, ...difficultyNote].join(" · ");
  return (
    <PageShell wide topBarEnd={<KofiBadge />}>
      <div className="gg-summary">
        <div className="gg-summary__head">
          <p className="gg-summary__meta gg-mono gg-text-muted">{meta}</p>
          <p className="gg-summary__score">
            <span>{score}</span> <span className="gg-summary__max gg-mono">/ {maxScore}</span>
          </p>
          <h1 className="gg-summary__heading">
            {heading === "perfect" ? <mark className="gg-mark">Perfect game!</mark> : "Your result"}
          </h1>
          <ul className="gg-summary__stats gg-mono">
            <li>
              <span>Perfect rounds</span>{" "}
              <span>
                {summary.perfectRounds} of {summary.rows.length}
              </span>
            </li>
            <li>
              <span>Hints used</span> <span>{summary.hintsUsed}</span>
            </li>
          </ul>
          <DailyComparison date={daily.date} difficulty={all[0].difficulty} score={score} />
        </div>

        <RoundTable summary={summary} onOpenRound={onOpenRound} />

        <div className="gg-summary__actions">
          {createErrorNotice}
          {share !== null && (
            <div className="gg-summary__share">
              <ShareButton text={share} />
            </div>
          )}
          <div className="gg-summary__buttons">
            <Button
              variant="secondary"
              onClick={() => createGame(RANDOM_OPTION.type, 5, all[0].difficulty)}
              disabled={creating}
            >
              {creating ? <Spinner size="sm" /> : "Play a Mixed game"}
            </Button>
            <Link href="/" className={buttonClass({ variant: "quiet" })}>
              Home
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

/** The results header: Ko-fi, then a link to every game. */
function ResultsNav(): React.JSX.Element {
  return (
    <>
      <KofiBadge />
      <Link href="/" className="gg-results__nav-link">
        All games
      </Link>
    </>
  );
}
