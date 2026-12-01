import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Spinner } from "../../ui";
import KofiBadge from "../../components/KofiBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import { useQueries } from "@tanstack/react-query";
import { roundQuery, useCreateGame } from "../../api/games";
import { creationErrorMessage } from "../../api/http";
import { GAME_NAMES } from "../names";
import { summariseGame } from "./summaryView";
import { DIFFICULTY_LABEL } from "./difficultyLabel";
import DailyDoneDialog from "../../daily/DailyDoneDialog";
import DailyResults from "../../daily/DailyResults";
import { entryFor, useDailyEntry, writeDaily, type DailyInfo } from "../../daily/dailyStorage";
import { useDailyShareText } from "../../daily/useDailyShareText";
import { useToday } from "../../daily/useToday";
import PageShell from "../../components/PageShell";
import RoundTable from "./RoundTable";
import ScoreHead from "./ScoreHead";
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

export default function GameSummary({
  gameId,
  totalRoundCount,
  onOpenRound,
  daily,
}: {
  gameId: string;
  totalRoundCount: number;
  onOpenRound: (round: number) => void;
  /** Set for a daily challenge: the Daily page, with the Daily done sheet once. */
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
  const stored = useDailyEntry();
  const todaysDaily = entryFor(stored, today);
  // The Daily done sheet opens once: closing it stores `revealSeen`, and `dismissed` hides it until that lands.
  const [dismissed, setDismissed] = useState(false);
  const dailyEntry = daily ? entryFor(stored, daily.date) : null;
  const doneOpen = !!dailyEntry?.result && dailyEntry.revealSeen !== true && !dismissed;
  const closeDone = () => {
    setDismissed(true);
    if (dailyEntry) writeDaily({ ...dailyEntry, revealSeen: true });
  };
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

  return (
    <>
      <DailyResults
        date={daily.date}
        difficulty={all[0].difficulty}
        score={score}
        maxScore={maxScore}
        share={share}
        summary={summary}
        onOpenRound={onOpenRound}
      />
      {doneOpen && (
        <DailyDoneDialog
          date={daily.date}
          difficulty={all[0].difficulty}
          score={score}
          maxScore={maxScore}
          rows={summary.rows}
          share={share}
          onClose={closeDone}
        />
      )}
    </>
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
