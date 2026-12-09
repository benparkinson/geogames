import { useRound } from "../api/games";
import { useWakeServer } from "../api/health";
import { hasStatus } from "../api/http";
import LoadingSpinner from "../components/LoadingSpinner";
import PageShell from "../components/PageShell";
import GameRoundPage from "../games/common/GameRoundPage";
import { Button, Notice, Spinner } from "../ui";
import { useIntroEntry } from "./introStorage";
import { useStartIntro } from "./useStartIntro";

function IntroStart(): React.JSX.Element {
  const { start, isPending, errorMessage } = useStartIntro();
  // Start waking a cold server while the player reads.
  useWakeServer();

  return (
    <PageShell>
      <div className="gg-welcome">
        <h1 className="gg-welcome__heading">Intro round</h1>
        <p className="gg-welcome__text">Five &apos;easy&apos; rounds to learn how it works.</p>
        {errorMessage !== null && !isPending && <Notice>{errorMessage}</Notice>}
        <Button variant="primary" block arrow onClick={start} disabled={isPending}>
          {isPending ? (
            <>
              <Spinner size="sm" decorative /> Starting…
            </>
          ) : (
            "Start"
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
