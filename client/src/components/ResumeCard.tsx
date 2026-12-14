import Link from "next/link";
import { useNowSeconds } from "../daily/useNowSeconds";
import { InProgressGame, removeInProgress, useInProgressGames } from "../games/common/inProgressStorage";
import { findGameModule, RANDOM_OPTION } from "../games/registry";
import { Button, buttonClass } from "../ui";

function titleOf(type: string): string | undefined {
  return type === RANDOM_OPTION.type ? RANDOM_OPTION.title : findGameModule(type)?.title;
}

function pointsText(score: number): string {
  return score === 1 ? "1 point" : `${score} points`;
}

/** Offers to go back to the unfinished games this browser started. Shows nothing on the server. */
export default function ResumeCard(): React.JSX.Element | null {
  const entries = useInProgressGames();
  const nowSeconds = useNowSeconds();
  if (nowSeconds === null) return null;

  const shown = entries
    .filter((e) => e.expiresAt > nowSeconds * 1000 && titleOf(e.gameType) !== undefined)
    .map((e) => ({ game: e, title: titleOf(e.gameType) as string }))
    .reverse();
  if (shown.length === 0) return null;

  const [newest, ...older] = shown;
  const game: InProgressGame = newest.game;

  return (
    <section className="gg-card gg-welcome gg-resume" aria-labelledby="gg-resume-heading">
      <h2 id="gg-resume-heading" className="gg-welcome__heading">
        Game in progress
      </h2>
      <p className="gg-resume__title">{newest.title}</p>
      <p className="gg-welcome__text">{`Round ${game.round + 1} of ${game.roundCount} · ${pointsText(game.score)}`}</p>
      <div className="gg-welcome__actions">
        <Link href={"/games/" + game.gameId} className={buttonClass({ variant: "primary" })}>
          Resume
        </Link>
        <Button variant="secondary" onClick={() => removeInProgress(game.gameId)}>
          Dismiss
        </Button>
      </div>
      {older.length > 0 && (
        <>
          <h3 className="gg-resume__subheading">Also in progress</h3>
          <ul className="gg-resume__list">
            {older.map(({ game: other, title }) => (
              <li key={other.gameId} className="gg-resume__row">
                <Link href={"/games/" + other.gameId} className="gg-resume__link">
                  {`${title} · Round ${other.round + 1} of ${other.roundCount}`}
                </Link>
                <Button
                  variant="quiet"
                  size="sm"
                  aria-label={`Dismiss ${title} game`}
                  onClick={() => removeInProgress(other.gameId)}
                >
                  ×
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
