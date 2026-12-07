import FooterBar from "./FooterBar";
import SettingsMenu from "./SettingsMenu";
import SiteTitle from "./SiteTitle";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

/**
 * The frame of a page with one card on it: the site header (home link, streak and settings), the card and the
 * footer. `kofi` adds the Ko-fi link above the footer; `wide` makes the card wider; `bare` drops the card's own
 * border and padding, for content (the daily ticket) that draws its own; `layout="results"` lets the results card
 * turn into two columns on a wide screen. `layout="challenge"` draws no card of its own: `children` and `aside`
 * are two columns on a wide screen, under `back`, and a narrow screen shows `children` alone.
 */
export default function PageShell({
  children,
  kofi = false,
  wide = false,
  bare = false,
  layout = "card",
  aside,
  back,
}: {
  children: React.ReactNode;
  kofi?: boolean;
  wide?: boolean;
  bare?: boolean;
  layout?: "card" | "results" | "challenge";
  aside?: React.ReactNode;
  back?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="gg-page page-full-height page-bg">
      <SiteHeader title={<SiteTitle />} trailing={<SettingsMenu />} />
      {layout === "challenge" ? (
        <div className="gg-challenge">
          {back && <div className="gg-challenge__back">{back}</div>}
          <div className="gg-challenge__columns">
            <div className="gg-challenge__card">{children}</div>
            {aside && <aside className="gg-challenge__aside">{aside}</aside>}
          </div>
        </div>
      ) : (
        <div
          className={
            "gg-card gg-page__card" +
            (wide ? " gg-card--wide" : "") +
            (bare ? " gg-page__card--bare" : "") +
            (layout === "results" ? " gg-page__card--results" : "")
          }
        >
          {children}
        </div>
      )}
      {kofi ? <FooterBar kofi /> : <SiteFooter pinned />}
    </div>
  );
}
