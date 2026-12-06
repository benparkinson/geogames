import SettingsMenu from "./SettingsMenu";
import SiteTitle from "./SiteTitle";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

/**
 * The frame of a page with one card on it: the site header (home link, streak and settings), the card and the
 * footer. `topBarEnd` goes in the header before the streak; `wide` makes the card wider; `bare` drops the card's
 * own border and padding, for content (the daily ticket) that draws its own; `layout="results"` lets the results
 * card turn into two columns on a wide screen.
 */
export default function PageShell({
  children,
  topBarEnd,
  wide = false,
  bare = false,
  layout = "card",
}: {
  children: React.ReactNode;
  topBarEnd?: React.ReactNode;
  wide?: boolean;
  bare?: boolean;
  layout?: "card" | "results";
}): React.JSX.Element {
  return (
    <div className="gg-page page-full-height page-bg">
      <SiteHeader title={<SiteTitle />} extra={topBarEnd} trailing={<SettingsMenu />} />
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
      <SiteFooter pinned />
    </div>
  );
}
