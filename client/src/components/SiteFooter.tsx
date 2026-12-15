import Link from "next/link";
import { useMessages } from "../i18n/useMessages";
import GameLinks from "./GameLinks";

/**
 * The foot of every page that isn't a full-screen game: the links to the credits and privacy page and the intro
 * round, and the list of games' landing pages. The list is in the HTML while closed, so search engines follow it.
 */
function SiteFooter({ pinned = false }: { pinned?: boolean }): React.JSX.Element {
  const m = useMessages().footer;
  return (
    <footer className={"gg-footer gg-text-muted" + (pinned ? " gg-footer--pinned" : "")}>
      <Link href="/privacy">{m.credits}</Link>
      <Link href="/intro">{m.intro}</Link>
      <details className="gg-footer__games">
        <summary>{m.games}</summary>
        <GameLinks className="gg-footer__list" />
      </details>
    </footer>
  );
}

export default SiteFooter;
