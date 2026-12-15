import Head from "next/head";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import ChallengeInvite from "../../challenge/ChallengeInvite";
import { hasStatus } from "../../api/http";
import { useChallengeScore } from "../../challenge/challengeStorage";
import { roundQuery, useRecordGuess, useRecordHint, useRound, useSubmitAnswer } from "../../api/games";
import { GameRoundView } from "../../api/types";
import type { DailyInfo } from "../../daily/dailyStorage";
import GameSummary from "./GameSummary";
import { summariseGame } from "./summaryView";
import { FINISHED, Round, RoundAnswer, UNANSWERED } from "./Model";
import LoadingSpinner from "../../components/LoadingSpinner";
import { pageActions } from "../../components/UpdateNotice";
import { removeInProgress, updateInProgress } from "./inProgressStorage";
import { findGameModule } from "../registry";
import { SITE_NAME } from "../../siteName";
import { useMessages } from "../../i18n/useMessages";
import { gameName } from "../names";
import { Button, Notice } from "../../ui";

/** The callbacks of the page that a `Round` hands to the game. */
type RoundActions = Pick<
  Round,
  "answerSave" | "retryAnswer" | "nextRound" | "goToRound" | "showSummary" | "recordHint" | "recordGuess"
>;

/** What a game component is told about its round: the server's view of it, and what the player can do next. */
function buildRound(
  data: GameRoundView,
  currentRound: number,
  kind: Round["kind"],
  hasClues: boolean,
  dailyDate: string | undefined,
  intro: boolean,
  fromChallenge: boolean,
  challengeTitle: string | undefined,
  actions: RoundActions,
): Round {
  return {
    ...actions,
    kind,
    hasNextRound: currentRound < data.totalRoundCount - 1,
    currentRound,
    totalRoundCount: data.totalRoundCount,
    answerState: data.answerState,
    hintCount: data.gameType.hintCount,
    guessLimit: data.gameType.guessLimit,
    hasClues,
    difficulty: data.difficulty,
    continents: data.continents,
    hintsUsed: data.hintsUsed,
    guesses: data.guesses,
    hintsTakenAt: data.hintsTakenAt,
    points: data.points,
    score: data.gameResult.score,
    maxScore: data.gameResult.maxScore,
    gameCompleted: data.gameResult.gameState === FINISHED,
    roundAnswerStates: data.gameResult.roundAnswerStates,
    roundPoints: data.gameResult.roundPoints,
    roundHintsUsed: data.gameResult.roundHintsUsed,
    roundFirstGuess: data.gameResult.roundFirstGuess,
    dailyDate,
    intro,
    fromChallenge,
    challengeTitle,
  };
}

/**
 * `daily` is set when the game is a daily challenge: the title says so, and the summary shares instead of replaying.
 * `intro` is set for the intro round, whose summary leads on to the daily and the other games.
 */
function GameRoundPage({
  gameId,
  daily,
  intro = false,
}: {
  gameId: string;
  daily?: DailyInfo;
  intro?: boolean;
}): React.JSX.Element {
  // Until the player acts, resume at the first unanswered round, which the first round's game result tells us.
  const [chosenRound, setRound] = useState<number | null>(null);
  const [summaryChoice, setSummaryChoice] = useState<boolean | null>(null);
  const firstRound = useRound(gameId, 0).data;
  // Until the player acts, a finished game opens on its results rather than on the first round.
  const showSummary = summaryChoice ?? (chosenRound === null && firstRound?.gameResult.gameState === FINISHED);
  const resumeRound = Math.max(0, firstRound?.gameResult.roundAnswerStates.indexOf(UNANSWERED) ?? 0);
  const currentRound = chosenRound ?? resumeRound;
  const { error, data, isLoading } = useRound(gameId, currentRound);
  // A mixed game's rounds can differ in type, so this is looked up for the round being shown.
  const gameModule = data ? findGameModule(data.gameType.name) : undefined;
  const submitAnswerMutation = useSubmitAnswer(gameId, currentRound, data?.totalRoundCount);
  const recordGuessMutation = useRecordGuess(gameId, currentRound);
  const recordHintMutation = useRecordHint(gameId, currentRound);
  const queryClient = useQueryClient();
  const fromChallenge = useChallengeScore(gameId) !== null;
  const router = useRouter();
  const messages = useMessages();
  const m = messages.round.page;
  // A game started with "Challenge a friend" opens on the invite, until the player starts or answers round 1.
  const inviting = !daily && !!router.query.invite && currentRound === 0 && data?.answerState === UNANSWERED;
  // The invite and a challenge's top bar name the game's type, or none for a mixed game, which only all the rounds
  // together tell.
  const gameRounds = useQueries({
    queries: Array.from({ length: data && (inviting || fromChallenge) ? data.totalRoundCount : 0 }, (_v, i) =>
      roundQuery(gameId, i),
    ),
  });
  const loadedRounds = gameRounds.flatMap((r) => (r.data ? [r.data] : []));
  // A round that failed to load only costs the invite and the top bar the game's name.
  const game =
    loadedRounds.length > 0 && loadedRounds.length === data?.totalRoundCount
      ? summariseGame(loadedRounds, messages)
      : null;

  // The home page's resume card follows the game: its round and score, until it is finished or gone. Only a game
  // that was started on this browser has an entry, and the daily and the intro never do.
  const tracked = !daily && !intro;
  const firstResult = firstRound?.gameResult;
  const gameFinished = firstResult?.gameState === FINISHED;
  const resumeScore = firstResult?.score;
  useEffect(() => {
    if (!tracked || resumeScore === undefined) return;
    if (gameFinished) removeInProgress(gameId);
    else updateInProgress(gameId, { round: resumeRound, score: resumeScore });
  }, [tracked, gameFinished, gameId, resumeRound, resumeScore]);
  const gone = hasStatus(error, 404);
  useEffect(() => {
    if (tracked && gone) removeInProgress(gameId);
  }, [tracked, gone, gameId]);

  // A round answered before this page loaded: its next round is the likely next click. Does nothing when cached.
  const answered = data !== undefined && data.answerState !== UNANSWERED;
  const totalRoundCount = data?.totalRoundCount ?? 0;
  useEffect(() => {
    if (answered && currentRound + 1 < totalRoundCount) {
      void queryClient.prefetchQuery(roundQuery(gameId, currentRound + 1));
    }
  }, [answered, currentRound, totalRoundCount, gameId, queryClient]);

  // Leaving a round before its answer is saved would show it as unanswered (a stale fetch of the next round can
  // also overwrite the patched game result), so every way out waits for the save.
  const answerSave: Round["answerSave"] = submitAnswerMutation.isError
    ? "failed"
    : submitAnswerMutation.isPending
      ? "saving"
      : "saved";

  function whenSaved(action: () => void): void {
    if (answerSave === "saved") {
      action();
    }
  }

  function nextRound(): void {
    whenSaved(() => setRound(currentRound + 1));
  }

  function goToRound(round: number): void {
    whenSaved(() => {
      setRound(round);
      setSummaryChoice(false);
    });
  }

  function showSummaryPage(): void {
    whenSaved(() => setSummaryChoice(true));
  }

  function retryAnswer(): void {
    // Only offered once the answer failed, so the mutation still holds its request.
    submitAnswerMutation.mutate(submitAnswerMutation.variables as RoundAnswer);
  }

  function submitAnswer(answer: RoundAnswer): void {
    // Pin the round, or the refreshed game result would move the resume point on by itself.
    setRound(currentRound);
    submitAnswerMutation.mutate(answer);
  }

  function renderGame(data: GameRoundView) {
    if (!gameModule) {
      // An old open tab can be given a game added since it loaded.
      return (
        <div className="gg-game-error">
          <Notice>
            <p>{`${SITE_NAME} ${m.updated}`}</p>
            <Button variant="primary" onClick={pageActions.reload}>
              {m.refresh}
            </Button>
          </Notice>
        </div>
      );
    }
    const kind = { title: gameName(messages, gameModule.type), Icon: gameModule.Icon };
    const round = buildRound(
      data,
      currentRound,
      kind,
      !!gameModule.hasClues,
      daily?.date,
      intro,
      fromChallenge,
      game?.gameTitle ?? undefined,
      {
        answerSave,
        retryAnswer,
        nextRound,
        goToRound,
        showSummary: showSummaryPage,
        recordHint: (hint) => recordHintMutation.mutate(hint),
        recordGuess: (guess) => recordGuessMutation.mutate(guess),
      },
    );

    // The key resets the round's state, and the game type can change between rounds of a mixed game.
    return (
      <gameModule.Component
        key={currentRound}
        data={data.data}
        round={round}
        answerCount={data.gameType.answerCount}
        submitAnswer={submitAnswer}
      />
    );
  }

  function renderInvite(data: GameRoundView) {
    if (gameRounds.some((r) => r.isPending)) {
      return <LoadingSpinner fullPage className="gg-text-correct" />;
    }
    return (
      <ChallengeInvite
        gameId={gameId}
        gameType={game && !game.mixed ? game.playAgainType : null}
        gameTitle={game?.gameTitle ?? null}
        roundCount={data.totalRoundCount}
        difficulty={data.difficulty}
        onStart={() => void router.replace("/games/" + gameId)}
      />
    );
  }

  function renderTitle() {
    if (!data) {
      return <title>{`${m.loading} | ${SITE_NAME}`}</title>;
    }
    if (!gameModule) {
      return <title>{`${m.unknown} | ${SITE_NAME}`}</title>;
    }
    if (daily) {
      return <title>{`${m.daily(daily.date)} | ${SITE_NAME}`}</title>;
    }
    return <title>{`${intro ? messages.intro.heading : gameName(messages, gameModule.type)} | ${SITE_NAME}`}</title>;
  }

  return (
    <>
      <Head>{renderTitle()}</Head>
      {error ? (
        <div className="gg-game-error gg-text-danger" role="alert">
          {m.loadFailed}
        </div>
      ) : isLoading || !data ? (
        <LoadingSpinner fullPage className="gg-text-correct" />
      ) : showSummary ? (
        <GameSummary
          gameId={gameId}
          totalRoundCount={data.totalRoundCount}
          onOpenRound={goToRound}
          daily={daily}
          intro={intro}
        />
      ) : inviting ? (
        renderInvite(data)
      ) : (
        renderGame(data)
      )}
    </>
  );
}

export default GameRoundPage;
