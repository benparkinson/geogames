import Link from "next/link";
import { useWakeServer } from "../api/health";
import { correctPoints, EASY_FREE_GUESSES, HINT_COST, WRONG_GUESS_COST } from "../games/common/scoring";
import { HintIcon, LifeIcon } from "../ui/icons";
import { LANDING, type LandingType } from "../games/landing";
import { MENU_OPTIONS } from "../games/registry";
import GameLinks from "./GameLinks";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import SiteTitle from "./SiteTitle";
import StartPanel from "./StartPanel";

const NORMAL_LIVES = 5;

/** One game's own page, for people arriving from a search: what it is, a Start button and how to play. */
export default function LandingPage({ type }: { type: LandingType }): React.JSX.Element {
  const { heading, intro, howToPlay, hintCount = 3 } = LANDING[type];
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
          A correct answer scores <strong>{correctPoints(hintCount, NORMAL_LIVES)}</strong>, and you get bonus points
          for the hints and lives you don&apos;t use.
        </p>
        <ul className="gg-scoring" aria-label="What earns bonus points">
          <li className="gg-scoring__row">
            <HintIcon aria-hidden="true" className="gg-token" data-kind="hint" data-state="unused" />
            <span className="gg-scoring__what">Each hint you don&apos;t use (there are {hintCount} per round)</span>
            <span className="gg-scoring__bonus">+{HINT_COST}</span>
          </li>
          <li className="gg-scoring__row">
            <LifeIcon aria-hidden="true" className="gg-token" data-kind="life" data-state="unused" />
            <span className="gg-scoring__what">
              Each life you have left (a wrong guess uses one, and you have {NORMAL_LIVES})
            </span>
            <span className="gg-scoring__bonus">+{WRONG_GUESS_COST}</span>
          </li>
        </ul>
        <p>But if you don&apos;t get the correct answer, you score 0.</p>
        <p>Easy gives you {EASY_FREE_GUESSES} extra lives. They are used first and don&apos;t change your score.</p>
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
