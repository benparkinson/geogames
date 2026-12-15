import Link from "next/link";
import { useMessages } from "../i18n/useMessages";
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
  const m = useMessages().intro;
  const { start, isPending, errorMessage } = useStartIntro();
  return (
    <PageShell kofi layout="results">
      <div className="gg-results">
        <div className="gg-results__side">
          <ScoreHead
            title={m.heading}
            score={summary.score}
            maxScore={summary.maxScore}
            tag={summary.heading === "perfect" ? { highlight: m.perfect } : null}
          />
          <div className="gg-results__actions">
            {errorMessage !== null && (
              <div className="gg-summary__error gg-text-danger" role="alert">
                {errorMessage}
              </div>
            )}
            <Link href="/daily" className={buttonClass({ variant: "primary", className: "gg-results__daily" })}>
              {m.playDaily}
            </Link>
            <Link href="/" className={buttonClass({ variant: "secondary" })}>
              {m.allGames}
            </Link>
            <Button variant="secondary" onClick={start} disabled={isPending}>
              {isPending ? <Spinner size="sm" /> : m.playAgain}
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
