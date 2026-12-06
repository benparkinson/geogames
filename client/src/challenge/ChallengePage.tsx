import Link from "next/link";
import { useChallenge, useCreateChallengeGame } from "../api/challenges";
import { useWakeServer } from "../api/health";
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
import { challengeMeta, difficultyName, sameRounds } from "./challengeText";
import Leaderboard from "./Leaderboard";

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * A friend's challenge: what they played and what to beat, and a button to start. A game is only made on the click,
 * never on load, because crawlers fetch the page. A browser that has already finished (or made) the challenge is
 * shown its result instead.
 */
export default function ChallengePage({ id }: { id: string | null }): React.JSX.Element {
  const { data, error, isPending } = useChallenge(id);
  const play = useCreateChallengeGame();
  const played = useChallengePlayed(id);
  // Start waking a cold server while the player reads.
  useWakeServer();

  if (id === null || (isPending && !error)) {
    return <LoadingSpinner fullPage className="gg-text-correct" />;
  }
  if (!data) {
    const expired = hasStatus(error, 404) || hasStatus(error, 400);
    return (
      <PageShell bare>
        <Ticket variant="friend" stripTag="h1">
          <h2 className="gg-ticket__heading">
            {expired ? "This challenge has expired" : "Couldn't load the challenge"}
          </h2>
          <p className="gg-daily__text">
            {expired
              ? "Challenges are kept for a week. Ask your friend for a new one, or play a game of your own."
              : "The server may be down. Try again in a moment."}
          </p>
          <Link href="/" className={buttonClass({ variant: "secondary", className: "gg-ticket__action" })}>
            Home
          </Link>
        </Ticket>
      </PageShell>
    );
  }

  const challenge = data;
  const challengeId = id;
  const mixed = data.gameMode === "RANDOM";
  const name = GAME_NAMES[data.gameMode as GameTypeName] ?? data.gameMode;
  const gameType = mixed ? null : data.gameMode;
  const meta = challengeMeta(mixed ? null : name, data.roundCount);

  if (played) {
    // The leaderboard includes this player, so a second entry on the top score is a tie.
    const tied = (data.entries?.filter((e) => e.score === data.score).length ?? 0) > 1;
    const standing =
      played.score >= data.score
        ? tied
          ? "You're tied for the lead!"
          : "You're in the lead!"
        : `The top score is ${data.score === data.maxScore ? "full marks, " : ""}${data.score} / ${data.maxScore}.`;
    return (
      <PageShell bare>
        <Ticket variant="friend" stripTag="h1" meta={meta}>
          <h2 className="gg-ticket__heading">You&apos;ve played this challenge</h2>
          {DIFFICULTY_LABEL[data.difficulty].map((label) => (
            <p key={label} className="gg-daily__text gg-mono">
              {label}
            </p>
          ))}
          <p className="gg-daily__text">{`You scored ${played.score} / ${played.maxScore}. ${standing}`}</p>
          {!!data.entries?.length && <Leaderboard entries={data.entries} entryCount={data.entryCount} topLabel="Top" />}
          <Link href="/" className={buttonClass({ variant: "secondary" })}>
            Home
          </Link>
        </Ticket>
      </PageShell>
    );
  }

  function start(): void {
    const { maxScore } = challenge;
    const score = challenge.entryCount === 0 ? null : challenge.score;
    // Remember that the new game is a challenge, and the score to beat, if there is one yet.
    play.mutate(challengeId, { onSuccess: (game) => saveChallengeScore({ gameId: game.id, score, maxScore }) });
  }

  const nobodyYet = data.entryCount === 0;
  // Nobody's initials are known until somebody has finished.
  const initials = data.entries?.[0]?.initials;
  // Full marks can't be beaten, only matched.
  const verb = data.score === data.maxScore ? "match" : "beat";

  return (
    <PageShell layout="challenge" aside={<ChallengeAside gameType={gameType} />}>
      <Ticket variant="friend" stripTag="h1" meta={meta}>
        <h2 className="gg-ticket__heading">{initials ? `${initials} challenged you` : "A friend challenged you"}</h2>
        <p className="gg-ticket__text gg-text-muted gg-challenge__summary">
          {`${capitalise(sameRounds(gameType, data.roundCount))} on ${difficultyName(data.difficulty)}.`}
          {!nobodyYet && ` Can you ${verb} their score?`}
        </p>
        {nobodyYet ? (
          <StatusLine>Your friend hasn&apos;t played yet</StatusLine>
        ) : (
          <ScoreHead score={data.score} maxScore={data.maxScore} tag={{ rest: "Score to beat" }} />
        )}
        {data.entries && (
          <div className="gg-challenge__board">
            <Leaderboard entries={data.entries} entryCount={data.entryCount} pendingYou />
          </div>
        )}
        <div aria-live="polite" className="gg-daily__status">
          {!!play.error && !play.isPending && (
            <Notice>{creationErrorMessage(play.error, "Couldn't start. The server may be down. Try again.")}</Notice>
          )}
        </div>
        <Button variant="primary" block arrow className="gg-ticket__action" onClick={start} disabled={play.isPending}>
          {play.isPending ? (
            <>
              <Spinner size="sm" decorative /> Starting…
            </>
          ) : (
            "Start round 1"
          )}
        </Button>
        {gameType !== null && gameType in LANDING && (
          <Link
            href={landingPath(gameType as LandingType)}
            className={buttonClass({ variant: "quiet", className: "gg-challenge__text-link gg-challenge__how" })}
          >
            How {name} works
          </Link>
        )}
      </Ticket>
    </PageShell>
  );
}
