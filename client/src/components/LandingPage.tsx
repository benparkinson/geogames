import Link from "next/link";
import { useWakeServer } from "../api/health";
import {
  EASY_FREE_GUESSES,
  HINT_COST,
  MAX_ROUND_POINTS,
  minCorrect,
  ROUND_START,
  WRONG_GUESS_COST,
} from "../games/common/scoring";
import { HintIcon, LifeIcon } from "../ui/icons";
import { LANDING, type LandingType } from "../games/landing";
import { MENU_OPTIONS } from "../games/registry";
import GameLinks from "./GameLinks";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import SiteTitle from "./SiteTitle";
import StartPanel from "./StartPanel";

const HINT_COUNT = 3;
const NORMAL_LIVES = 5;

/** One game's own page, for people arriving from a search: what it is, a Start button and how to play. */
export default function LandingPage({ type }: { type: LandingType }): React.JSX.Element {
  const { heading, intro, howToPlay } = LANDING[type];
  // Every landing type is a registered game, which the landing tests check.
  const option = MENU_OPTIONS.find((candidate) => candidate.type === type)!;
  useWakeServer();

  return (
    <div className="gg-page page-full-height page-bg">
      <SiteHeader title={<SiteTitle />} />
      <main className="gg-card gg-page__card gg-page__card--roomy">
        <h1 className="gg-page__heading">{heading}</h1>
        {intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <div className="gg-landing__start">
          <StartPanel option={option} howToPlayLink={false} />
        </div>

        <h2 className="gg-page__section">How to play</h2>
        <ol>
          {howToPlay.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <h2 className="gg-page__section">Scoring</h2>
        <p>
          Every round starts at <strong>{ROUND_START}</strong>.
        </p>
        <ul className="gg-scoring" aria-label="What costs points">
          <li className="gg-scoring__row">
            <HintIcon aria-hidden="true" className="gg-token" data-kind="hint" data-state="unused" />
            <span className="gg-scoring__what">Each hint you use (up to {HINT_COUNT} per round)</span>
            <span className="gg-scoring__cost">−{HINT_COST}</span>
          </li>
          <li className="gg-scoring__row">
            <LifeIcon aria-hidden="true" className="gg-token" data-kind="life" data-state="unused" />
            <span className="gg-scoring__what">Each wrong guess (the {NORMAL_LIVES}th ends the round with 0)</span>
            <span className="gg-scoring__cost">−{WRONG_GUESS_COST}</span>
          </li>
        </ul>
        <p>
          Get it right and you keep what&apos;s left: always{" "}
          <strong>
            {minCorrect(HINT_COUNT, NORMAL_LIVES)} to {MAX_ROUND_POINTS}
          </strong>
          .
        </p>
        <p>Easy gives you {EASY_FREE_GUESSES} extra wrong guesses that cost nothing.</p>
        <p>Geoggernaut is free, needs no account and is played in your browser.</p>

        <h2 className="gg-page__section">More games</h2>
        <GameLinks className="gg-landing__games" except={type} />
        <p className="gg-page__last">
          Or take the <Link href="/daily">daily challenge</Link>: five puzzles, the same for everyone today.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
