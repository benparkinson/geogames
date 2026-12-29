import Link from "next/link";
import { useChallenge, useCreateChallengeGame } from "../api/challenges";
import { useMessages } from "../i18n/useMessages";
import { creationErrorMessage, hasStatus } from "../api/http";
import LoadingSpinner from "../components/LoadingSpinner";
import PageShell from "../components/PageShell";
import Ticket from "../components/Ticket";
import { DIFFICULTY_LABEL } from "../games/common/difficultyLabel";
import ScoreHead from "../games/common/ScoreHead";
import { LANDING, landingPath, type LandingType } from "../games/landing";
import { GAME_NAMES, type GameTypeName } from "../games/names";
import { Button, buttonClass, Notice, Spinner, StatusLine } from "../ui";
import ChallengeAside from "./ChallengeAside";
import { saveChallengeScore, useChallengePlayed } from "./challengeStorage";
import { challengeMeta, sameRounds } from "./challengeText";
import Leaderboard from "./Leaderboard";

/**
 * A friend's challenge: what they played and what to beat, and a button to start. A game is only made on the click,
 * never on load, because crawlers fetch the page. A browser that has already finished (or made) the challenge is
 * shown its result instead.
 */
export default function ChallengePage({ id }: { id: string | null }): React.JSX.Element {
  const messages = useMessages();
  const m = messages.challenge;
  const { data, error, isPending } = useChallenge(id);
  const play = useCreateChallengeGame();
  const played = useChallengePlayed(id);

  if (id === null || (isPending && !error)) {
    return <LoadingSpinner fullPage className="gg-text-correct" />;
  }
  if (!data) {
    const expired = hasStatus(error, 404) || hasStatus(error, 400);
    return (
      <PageShell bare>
        <Ticket variant="friend" stripTag="h1">
          <h2 className="gg-ticket__heading">{expired ? m.expired : m.loadFailed}</h2>
          <p className="gg-daily__text">{expired ? m.expiredText : m.loadFailedText}</p>
          <Link href="/" className={buttonClass({ variant: "secondary", className: "gg-ticket__action" })}>
            {m.home}
          </Link>
        </Ticket>
      </PageShell>
    );
  }

  const difficultyNames = {
    EASY: messages.difficulty.easy,
    NORMAL: messages.difficulty.normal,
    HARD: messages.difficulty.hard,
  };
  const challenge = data;
  const challengeId = id;
  const mixed = data.gameMode === "RANDOM";
  const name = GAME_NAMES[data.gameMode as GameTypeName] ?? data.gameMode;
  const gameType = mixed ? null : data.gameMode;
  const meta = challengeMeta(m, mixed ? null : name, data.roundCount);

  if (played) {
    // The leaderboard includes this player, so a second entry on the top score is a tie.
    const tied = (data.entries?.filter((e) => e.score === data.score).length ?? 0) > 1;
    const standing =
      played.score >= data.score
        ? tied
          ? m.tied
          : m.lead
        : m.topScore(data.score === data.maxScore, data.score, data.maxScore);
    return (
      <PageShell bare>
        <Ticket variant="friend" stripTag="h1" meta={meta}>
          <h2 className="gg-ticket__heading">{m.playedHeading}</h2>
          {DIFFICULTY_LABEL[data.difficulty].map((label) => (
            <p key={label} className="gg-daily__text gg-mono">
              {label}
            </p>
          ))}
          <p className="gg-daily__text">{m.youScored(played.score, played.maxScore, standing)}</p>
          {!!data.entries?.length && (
            <Leaderboard entries={data.entries} entryCount={data.entryCount} topLabel={m.top} />
          )}
          <Link href="/" className={buttonClass({ variant: "secondary" })}>
            {m.home}
          </Link>
        </Ticket>
      </PageShell>
    );
  }

  function start(): void {
    const { maxScore } = challenge;
    const score = challenge.entryCount === 0 ? null : challenge.score;
    // Remember that the new game is a challenge, and the score to beat, if there is one yet.
    play.mutate(
      { challengeId, gameMode: challenge.gameMode, roundCount: challenge.roundCount },
      { onSuccess: (game) => saveChallengeScore({ gameId: game.id, score, maxScore }) },
    );
  }

  const nobodyYet = data.entryCount === 0;
  // Nobody's initials are known until somebody has finished.
  const initials = data.entries?.[0]?.initials;
  // Full marks can't be beaten, only matched.
  const verb = data.score === data.maxScore ? "match" : "beat";

  return (
    <PageShell layout="challenge" aside={<ChallengeAside gameType={gameType} />}>
      <Ticket variant="friend" stripTag="h1" meta={meta}>
        <h2 className="gg-ticket__heading">{initials ? m.challengedYou(initials) : m.aFriendChallengedYou}</h2>
        <p className="gg-ticket__text gg-text-muted gg-challenge__summary">
          {m.summary(sameRounds(m, gameType, data.roundCount), difficultyNames[data.difficulty])}
          {!nobodyYet && ` ${verb === "match" ? m.canYouMatch : m.canYouBeat}`}
        </p>
        {nobodyYet ? (
          <StatusLine>{m.notPlayedYet}</StatusLine>
        ) : (
          <ScoreHead score={data.score} maxScore={data.maxScore} tag={{ rest: m.scoreToBeat }} />
        )}
        {data.entries && (
          <div className="gg-challenge__board">
            <Leaderboard entries={data.entries} entryCount={data.entryCount} pendingYou />
          </div>
        )}
        <div aria-live="polite" className="gg-daily__status">
          {!!play.error && !play.isPending && <Notice>{creationErrorMessage(play.error, m.startError)}</Notice>}
        </div>
        <Button variant="primary" block arrow className="gg-ticket__action" onClick={start} disabled={play.isPending}>
          {play.isPending ? (
            <>
              <Spinner size="sm" decorative /> {m.starting}
            </>
          ) : (
            m.startRound
          )}
        </Button>
        {gameType !== null && gameType in LANDING && (
          <Link
            href={landingPath(gameType as LandingType)}
            className={buttonClass({ variant: "quiet", className: "gg-challenge__text-link gg-challenge__how" })}
          >
            {m.howWorks(name)}
          </Link>
        )}
      </Ticket>
    </PageShell>
  );
}
