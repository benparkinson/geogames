import { useRound } from "../api/games";
import { hasStatus } from "../api/http";
import { useMessages } from "../i18n/useMessages";
import LoadingSpinner from "../components/LoadingSpinner";
import PageShell from "../components/PageShell";
import GameRoundPage from "../games/common/GameRoundPage";
import { Button, Notice, Spinner } from "../ui";
import { useIntroEntry } from "./introStorage";
import { useStartIntro } from "./useStartIntro";

function IntroStart(): React.JSX.Element {
  const m = useMessages().intro;
  const { start, isPending, errorMessage } = useStartIntro();

  return (
    <PageShell>
      <div className="gg-welcome">
        <h1 className="gg-welcome__heading">{m.heading}</h1>
        <p className="gg-welcome__text">{m.text}</p>
        {errorMessage !== null && !isPending && <Notice>{errorMessage}</Notice>}
        <Button variant="primary" block arrow onClick={start} disabled={isPending}>
          {isPending ? (
            <>
              <Spinner size="sm" decorative /> {m.starting}
            </>
          ) : (
            m.start
          )}
        </Button>
      </div>
    </PageShell>
  );
}

/** The stored game, or the start screen if the server has deleted it. */
function Game({ gameId }: { gameId: string }): React.JSX.Element {
  const first = useRound(gameId, 0);
  if (hasStatus(first.error, 404)) return <IntroStart />;
  return <GameRoundPage gameId={gameId} intro />;
}

export default function IntroPage(): React.JSX.Element {
  const entry = useIntroEntry();

  if (entry === undefined) return <LoadingSpinner fullPage className="gg-text-correct" />;
  if (entry?.status !== "started") return <IntroStart />;
  // The key starts the page afresh when the player takes the intro again.
  return <Game key={entry.gameId} gameId={entry.gameId} />;
}
