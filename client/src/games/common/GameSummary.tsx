import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonClass, Spinner } from "../../ui";
import LoadingSpinner from "../../components/LoadingSpinner";
import { useQueries } from "@tanstack/react-query";
import { roundQuery, useCreateGame } from "../../api/games";
import { creationErrorMessage } from "../../api/http";
import { gameName } from "../names";
import { usePlaceLabel } from "../../i18n/placeLabels";
import { useMessages, type Messages } from "../../i18n/useMessages";
import { summariseGame } from "./summaryView";
import { difficultyLabel } from "./difficultyLabel";
import DailyResults from "../../daily/DailyResults";
import { entryFor, useDailyEntry, type DailyInfo } from "../../daily/dailyStorage";
import { useDailyShareText } from "../../daily/useDailyShareText";
import { useToday } from "../../daily/useToday";
import PageShell from "../../components/PageShell";
import IntroResults from "../../intro/IntroResults";
import RoundTable from "./RoundTable";
import ScoreHead from "./ScoreHead";
import type { ChallengeTableResponse } from "../../api/types";
import ChallengeShare from "../../challenge/ChallengeShare";
import { recordChallengePlayed, useChallengeScore } from "../../challenge/challengeStorage";
import InitialsForm from "../../challenge/InitialsForm";
import Leaderboard from "../../challenge/Leaderboard";
import { useChallengeTable, useCreateChallenge } from "../../api/challenges";
import { FINISHED } from "./Model";

/** The tag under the big score: where the player stands in the game's leaderboard. */
function leaderboardTag(
  table: ChallengeTableResponse | undefined,
  perfect: boolean,
  m: Messages,
): { highlight: string; rest?: string } | null {
  const own = table && (table.entries.find((e) => e.you) ?? table.yours);
  if (table && own) {
    return table.entryCount <= 1
      ? { highlight: m.summary.firstToFinish, rest: m.summary.theseRounds }
      : { highlight: m.summary.rankOf(own.rank, table.entryCount), rest: m.summary.onThisGame };
  }
  return perfect ? { highlight: m.summary.perfect } : null;
}

export default function GameSummary({
  gameId,
  totalRoundCount,
  onOpenRound,
  daily,
  intro = false,
}: {
  gameId: string;
  totalRoundCount: number;
  onOpenRound: (round: number) => void;
  /** Set for a daily challenge: the Daily page. */
  daily?: DailyInfo;
  /** Set for the intro round, which can't be made into a challenge. */
  intro?: boolean;
}): React.JSX.Element {
  const messages = useMessages();
  usePlaceLabel();
  const results = useQueries({
    queries: Array.from({ length: totalRoundCount }, (_v, i) => roundQuery(gameId, i)),
  });
  const { createGame, isLoading: creating, error: createError } = useCreateGame();

  const all = results.flatMap((r) => (r.data ? [r.data] : []));
  // Called before the early return below: a hook can't be skipped.
  const share = useDailyShareText(daily, all[0]);
  const friend = useChallengeScore(gameId);
  const today = useToday();
  const stored = useDailyEntry();
  const todaysDaily = entryFor(stored, today);
  const freePlayFinished = !daily && !intro && all[0]?.gameResult.gameState === FINISHED;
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

  const summary = summariseGame(all, messages);
  const { score, maxScore, heading, gameTitle } = summary;
  const gameType = summary.playAgainType;
  const difficultyNote = difficultyLabel(summary.difficulty, messages);
  // A daily that was started but not finished still counts as not done.
  const offerDaily = freePlayFinished && today !== null && !todaysDaily?.result;
  const createErrorNotice = !!createError && (
    <div className="gg-summary__error gg-text-danger" role="alert">
      {creationErrorMessage(createError, messages.summary.createFailed)}
    </div>
  );

  if (intro) {
    return <IntroResults summary={summary} onOpenRound={onOpenRound} />;
  }

  if (!daily) {
    // The only player so far: the initials come before there is a leaderboard worth showing.
    const initialsOnly = !!table?.canEnterInitials && table.entryCount <= 1;
    return (
      <PageShell kofi layout="results">
        <div className="gg-results">
          <div className="gg-results__side">
            <ScoreHead
              title={gameTitle ?? gameName(messages, "RANDOM")}
              score={score}
              maxScore={maxScore}
              tag={leaderboardTag(table, heading === "perfect", messages)}
            />
            {difficultyNote.length > 0 && (
              <p className="gg-results__difficulty gg-text-muted">{difficultyNote.join(" · ")}</p>
            )}

            <div className="gg-results__actions">
              {createErrorNotice}
              {freePlayFinished && <ChallengeShare gameId={gameId} round={all[0]} gameTitle={gameTitle} />}
              <Button
                variant="secondary"
                onClick={() => createGame(gameType, totalRoundCount, all[0].difficulty)}
                disabled={creating}
              >
                {creating ? <Spinner size="sm" /> : messages.summary.playAnother}
              </Button>
              {offerDaily && (
                <Link href="/daily" className={buttonClass({ variant: "secondary", className: "gg-results__daily" })}>
                  {messages.summary.playDaily}
                </Link>
              )}
            </div>

            {table?.canEnterInitials && <InitialsForm gameId={gameId} />}
            {table && !initialsOnly && (
              <Leaderboard entries={table.entries} yours={table.yours} entryCount={table.entryCount} />
            )}
          </div>

          <div className="gg-results__rounds">
            <RoundTable summary={summary} onOpenRound={onOpenRound} />
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <DailyResults
      date={daily.date}
      difficulty={all[0].difficulty}
      score={score}
      maxScore={maxScore}
      share={share}
      rounds={{ summary, onOpenRound }}
    />
  );
}
