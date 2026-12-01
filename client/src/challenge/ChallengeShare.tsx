import { useState } from "react";
import { useChallengeTable, useCreateChallenge } from "../api/challenges";
import type { GameRoundView } from "../api/types";
import { ShareIcon } from "../ui/icons";
import ShareButton from "../daily/ShareButton";
import { resultFromGame } from "../daily/result";
import { Button, Dialog, Notice, Spinner } from "../ui";
import { useChallengeScore } from "./challengeStorage";
import { challengePassOnText, challengeReplyText, challengeShareText } from "./shareText";

/**
 * The share buttons for a finished game that isn't a daily: "Challenge a friend" for whoever made the challenge,
 * a "Share" button (opening a sheet with "Reply with your score" and "Pass it on") for whoever took it. Mounting it makes the challenge (once per page load), so by the
 * time the player clicks the link is ready and the click can copy straight away.
 */
export default function ChallengeShare({
  gameId,
  round,
  gameTitle,
}: {
  gameId: string;
  round: GameRoundView;
  /** The type of the game's rounds, named in the copied text; null for a Mixed game. */
  gameTitle: string | null;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const { data, isError } = useCreateChallenge(gameId);
  // The leaderboard says whether the player made the challenge or took it.
  const table = useChallengeTable(gameId, !!data);
  // The score this player was set, kept when they opened the challenge.
  const friend = useChallengeScore(gameId);

  if (isError) {
    return <Notice>Couldn&apos;t make a challenge link</Notice>;
  }
  // Wait for the table too: the button must not change its meaning under the player's finger.
  if (!data || table.isLoading) {
    return (
      <Button variant="primary" disabled>
        <Spinner size="sm" decorative /> Challenge a friend
      </Button>
    );
  }
  const result = resultFromGame(round.gameResult);
  const own = table.data?.entries.find((e) => e.you) ?? table.data?.yours;
  // Without a table, the plain invitation still shares the right link.
  if (!table.data || table.data.creator || !own) {
    return <ShareButton text={challengeShareText(result, gameTitle, data.id)} label="Challenge a friend" />;
  }
  const { entries, entryCount } = table.data;
  // The entries are in rank order, so the first that isn't this game's is the best of the others.
  const bestOther = entries.find((e) => !e.you)?.score ?? null;
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <ShareIcon aria-hidden="true" /> Share
      </Button>
      {open && (
        <Dialog title="Share your result" variant="sheet" onClose={() => setOpen(false)}>
          <div className="gg-share__choice">
            <p className="gg-text-muted">Tell the friend who challenged you how you did.</p>
            <ShareButton
              text={challengeReplyText(result, gameTitle, friend?.score ?? bestOther, own.rank, entryCount, data.id)}
              label="Reply with your score"
            />
          </div>
          <div className="gg-share__choice">
            <p className="gg-text-muted">Send the challenge on to someone new.</p>
            <ShareButton
              text={challengePassOnText(result, gameTitle, own.rank, entryCount, bestOther, data.id)}
              label="Pass it on"
              variant="secondary"
            />
          </div>
        </Dialog>
      )}
    </>
  );
}
