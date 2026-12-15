import Link from "next/link";
import { fill } from "../i18n/fill";
import { useMessages } from "../i18n/useMessages";
import { EASY_FREE_GUESSES } from "../games/common/scoring";
import type { LandingType } from "../games/landing";
import { MENU_OPTIONS } from "../games/registry";
import GameLinks from "./GameLinks";
import HowItWorks from "./HowItWorks";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import SiteTitle from "./SiteTitle";
import StartPanel from "./StartPanel";

/**
 * One game's own page, for people arriving from a search: what it is, a Start button and how to play.
 * On a wide screen the guide is a second column, beside the game and its Start panel.
 */
export default function LandingPage({ type }: { type: LandingType }): React.JSX.Element {
  const messages = useMessages();
  const m = messages.landing;
  const { heading, intro, howToPlay } = messages.landingPages[type];
  // Every landing type is a registered game, which the landing tests check.
  const option = MENU_OPTIONS.find((candidate) => candidate.type === type)!;

  return (
    <div className="gg-page page-full-height page-bg">
      <SiteHeader title={<SiteTitle />} />
      <main className="gg-card gg-page__card gg-page__card--roomy gg-page__card--landing">
        <div className="gg-landing">
          <div className="gg-landing__lead">
            <h1 className="gg-page__heading">{heading}</h1>
            {intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <div className="gg-landing__start">
              <StartPanel option={option} howToPlayLink={false} />
            </div>
          </div>

          <div className="gg-landing__guide">
            <h2 className="gg-page__section">{m.howToPlay}</h2>
            <ol className="gg-landing__steps">
              {howToPlay.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <HowItWorks heading={m.scoring} />
            <p>{m.easyLives(EASY_FREE_GUESSES)}</p>
            <p>{m.free}</p>

            <h2 className="gg-page__section">{m.moreGames}</h2>
            <GameLinks className="gg-landing__games" except={type} />
            <p className="gg-page__last">{fill(m.daily, { link: <Link href="/daily">{m.dailyLink}</Link> })}</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
