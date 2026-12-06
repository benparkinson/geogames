import Link from "next/link";
import { useCreateChallenge } from "../api/challenges";
import type { Difficulty } from "../api/types";
import ShareButton from "../daily/ShareButton";
import PageShell from "../components/PageShell";
import Ticket from "../components/Ticket";
import { Button, buttonClass, Notice, Spinner } from "../ui";
import { ShareIcon } from "../ui/icons";
import ChallengeAside from "./ChallengeAside";
import { challengeMeta, sameRounds } from "./challengeText";
import { challengeInviteLine, challengeInviteText } from "./shareText";

/**
 * Shown before round 1 of a game started with "Challenge a friend": makes the challenge and offers its link, so
 * friends can play without waiting for this player to finish. Starting never depends on the link.
 */
export default function ChallengeInvite({
  gameId,
  gameType,
  gameTitle,
  roundCount,
  difficulty,
  onStart,
}: {
  gameId: string;
  /** The type of the game's rounds and its name; both null for a Mixed game. */
  gameType: string | null;
  gameTitle: string | null;
  roundCount: number;
  difficulty: Difficulty;
  onStart: () => void;
}): React.JSX.Element {
  const { data, isError } = useCreateChallenge(gameId);

  return (
    <PageShell
      layout="challenge"
      aside={<ChallengeAside gameType={gameType} />}
      back={
        <Link href="/#free-play" className={buttonClass({ variant: "quiet", className: "gg-challenge__text-link" })}>
          Back to free play
        </Link>
      }
    >
      <Ticket variant="friend" stripTag="h1" meta={challengeMeta(gameTitle, roundCount)}>
        <h2 className="gg-ticket__heading">Challenge a friend</h2>
        <p className="gg-ticket__text gg-text-muted">
          Your friend gets {sameRounds(gameType, roundCount)}. Send the link now, or after you play so they know the
          score to beat.
        </p>
        <p className="gg-ticket__text gg-challenge__preview">
          {challengeInviteLine(gameTitle, roundCount, difficulty)}
        </p>
        <div className="gg-challenge__copy">
          {isError ? (
            <Notice>Couldn&apos;t make a challenge link</Notice>
          ) : data ? (
            <ShareButton
              text={challengeInviteText(gameTitle, roundCount, difficulty, data.id)}
              label="Copy challenge link"
              copiedLabel="Link copied"
              variant="secondary"
            />
          ) : (
            <Button variant="secondary" disabled>
              <Spinner size="sm" decorative /> <ShareIcon aria-hidden="true" /> Copy challenge link
            </Button>
          )}
        </div>
        <Button variant="primary" block arrow className="gg-ticket__action" onClick={onStart}>
          Start round 1
        </Button>
      </Ticket>
    </PageShell>
  );
}
