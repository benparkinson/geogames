import Link from "next/link";
import PageShell from "../components/PageShell";
import RoundTable from "../games/common/RoundTable";
import ScoreHead from "../games/common/ScoreHead";
import type { GameSummaryView } from "../games/common/summaryView";
import { Button, buttonClass, Spinner } from "../ui";
import { useStartIntro } from "./useStartIntro";

/** The results of an intro game: on to the daily or the other games, with no replay of free play or challenge. */
export default function IntroResults({
  summary,
  onOpenRound,
}: {
  summary: GameSummaryView;
  onOpenRound: (round: number) => void;
}): React.JSX.Element {
  const { start, isPending, errorMessage } = useStartIntro();
  return (
    <PageShell kofi layout="results">
      <div className="gg-results">
        <div className="gg-results__side">
          <ScoreHead
            title="Intro round"
            score={summary.score}
            maxScore={summary.maxScore}
            tag={summary.heading === "perfect" ? { highlight: "Perfect game" } : null}
          />
          <div className="gg-results__actions">
            {errorMessage !== null && (
              <div className="gg-summary__error gg-text-danger" role="alert">
                {errorMessage}
              </div>
            )}
            <Link href="/daily" className={buttonClass({ variant: "primary", className: "gg-results__daily" })}>
              Play today&apos;s daily
            </Link>
            <Link href="/" className={buttonClass({ variant: "secondary" })}>
              All games
            </Link>
            <Button variant="secondary" onClick={start} disabled={isPending}>
              {isPending ? <Spinner size="sm" /> : "Play the intro again"}
            </Button>
          </div>
        </div>
        <div className="gg-results__rounds">
          <RoundTable summary={{ ...summary, mixed: true }} onOpenRound={onOpenRound} />
        </div>
      </div>
    </PageShell>
  );
}
