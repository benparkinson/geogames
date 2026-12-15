import Link from "next/link";
import { useNowSeconds } from "../daily/useNowSeconds";
import { InProgressGame, removeInProgress, useInProgressGames } from "../games/common/inProgressStorage";
import { useMessages, type Messages } from "../i18n/useMessages";
import { findGameModule } from "../games/registry";
import { gameName } from "../games/names";
import { Button, buttonClass } from "../ui";

/** The game's name, or undefined for a type this build doesn't have. */
function titleOf(m: Messages, type: string): string | undefined {
  return type === "RANDOM" || findGameModule(type) ? gameName(m, type) : undefined;
}

function pointsText(m: Messages["resume"], score: number): string {
  return score === 1 ? m.point : m.points(score);
}

/** Offers to go back to the unfinished games this browser started. Shows nothing on the server. */
export default function ResumeCard(): React.JSX.Element | null {
  const messages = useMessages();
  const m = messages.resume;
  const entries = useInProgressGames();
  const nowSeconds = useNowSeconds();
  if (nowSeconds === null) return null;

  const shown = entries
    .filter((e) => e.expiresAt > nowSeconds * 1000 && titleOf(messages, e.gameType) !== undefined)
    .map((e) => ({ game: e, title: titleOf(messages, e.gameType) as string }))
    .reverse();
  if (shown.length === 0) return null;

  const [newest, ...older] = shown;
  const game: InProgressGame = newest.game;

  return (
    <section className="gg-card gg-welcome gg-resume" aria-labelledby="gg-resume-heading">
      <h2 id="gg-resume-heading" className="gg-welcome__heading">
        {m.heading}
      </h2>
      <p className="gg-resume__title">{newest.title}</p>
      <p className="gg-welcome__text">{`${m.round(game.round + 1, game.roundCount)} · ${pointsText(m, game.score)}`}</p>
      <div className="gg-welcome__actions">
        <Link href={"/games/" + game.gameId} className={buttonClass({ variant: "primary" })}>
          {m.resume}
        </Link>
        <Button variant="secondary" onClick={() => removeInProgress(game.gameId)}>
          {m.dismiss}
        </Button>
      </div>
      {older.length > 0 && (
        <>
          <h3 className="gg-resume__subheading">{m.also}</h3>
          <ul className="gg-resume__list">
            {older.map(({ game: other, title }) => (
              <li key={other.gameId} className="gg-resume__row">
                <Link href={"/games/" + other.gameId} className="gg-resume__link">
                  {`${title} · ${m.round(other.round + 1, other.roundCount)}`}
                </Link>
                <Button
                  variant="quiet"
                  size="sm"
                  aria-label={m.dismissGame(title)}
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
