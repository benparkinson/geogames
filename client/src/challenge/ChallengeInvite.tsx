import { useCreateChallenge } from "../api/challenges";
import type { Difficulty } from "../api/types";
import ShareButton from "../daily/ShareButton";
import PageShell from "../components/PageShell";
import Ticket from "../components/Ticket";
import { Button, Notice, Spinner } from "../ui";
import { challengeInviteLine, challengeInviteText } from "./shareText";

/**
 * Shown before round 1 of a game started with "Challenge a friend": makes the challenge and offers its link, so
 * friends can play without waiting for this player to finish. Starting never depends on the link.
 */
export default function ChallengeInvite({
  gameId,
  gameTitle,
  roundCount,
  difficulty,
  onStart,
}: {
  gameId: string;
  /** The type of the game's rounds; null for a Mixed game. */
  gameTitle: string | null;
  roundCount: number;
  difficulty: Difficulty;
  onStart: () => void;
}): React.JSX.Element {
  const { data, isError } = useCreateChallenge(gameId);

  return (
    <PageShell bare>
      <Ticket
        stripTag="h1"
        label="Challenge"
        date={null}
        footerBar
        footer={
          <Button variant="primary" block onClick={onStart}>
            Start round 1
          </Button>
        }
      >
        <h2 className="gg-ticket__heading">Challenge a friend</h2>
        <p className="gg-daily__text">{challengeInviteLine(gameTitle, roundCount, difficulty)}</p>
        {isError ? (
          <Notice>Couldn&apos;t make a challenge link</Notice>
        ) : data ? (
          <ShareButton
            text={challengeInviteText(gameTitle, roundCount, difficulty, data.id)}
            label="Copy challenge link"
          />
        ) : (
          <Button variant="primary" disabled>
            <Spinner size="sm" decorative /> Copy challenge link
          </Button>
        )}
      </Ticket>
    </PageShell>
  );
}
