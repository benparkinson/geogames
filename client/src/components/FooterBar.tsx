import KofiBadge from "./KofiBadge";
import SiteFooter from "./SiteFooter";

/**
 * The bar at the foot of a page: the Ko-fi link (with `kofi`) above the site footer. It sits at the bottom of a
 * short page and sticks to the bottom of the screen on a long one.
 */
export default function FooterBar({ kofi = false }: { kofi?: boolean }): React.JSX.Element {
  return (
    <div className="gg-footer-bar">
      <div className="gg-footer-bar__inner">
        {kofi && <KofiBadge />}
        <SiteFooter />
      </div>
    </div>
  );
}
