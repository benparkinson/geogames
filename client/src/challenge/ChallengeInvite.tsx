import Link from "next/link";
import { useCreateChallenge } from "../api/challenges";
import type { Difficulty } from "../api/types";
import { useMessages } from "../i18n/useMessages";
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
  const messages = useMessages();
  const m = messages.challenge;
  const { data, isError } = useCreateChallenge(gameId);

  return (
    <PageShell
      layout="challenge"
      aside={<ChallengeAside gameType={gameType} />}
      back={
        <Link href="/#free-play" className={buttonClass({ variant: "quiet", className: "gg-challenge__text-link" })}>
          {m.backToFreePlay}
        </Link>
      }
    >
      <Ticket variant="friend" stripTag="h1" meta={challengeMeta(m, gameTitle, roundCount)}>
        <h2 className="gg-ticket__heading">{m.heading}</h2>
        <p className="gg-ticket__text gg-text-muted">{m.inviteText(sameRounds(m, gameType, roundCount))}</p>
        <p className="gg-ticket__text gg-challenge__preview">
          {challengeInviteLine(gameTitle, roundCount, difficulty, messages)}
        </p>
        <div className="gg-challenge__copy">
          {isError ? (
            <Notice>{m.linkFailed}</Notice>
          ) : data ? (
            <ShareButton
              text={challengeInviteText(gameTitle, roundCount, difficulty, data.id, messages)}
              label={m.copyLink}
              copiedLabel={m.linkCopied}
              variant="secondary"
            />
          ) : (
            <Button variant="secondary" disabled>
              <Spinner size="sm" decorative /> <ShareIcon aria-hidden="true" /> {m.copyLink}
            </Button>
          )}
        </div>
        <Button variant="primary" block arrow className="gg-ticket__action" onClick={onStart}>
          {m.startRound}
        </Button>
      </Ticket>
    </PageShell>
  );
}
