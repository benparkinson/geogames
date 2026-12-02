import type { IconComponent } from "./icons";

const BULB = "M12 2.5a6.5 6.5 0 0 0-3.9 11.7c.8.6 1.4 1.5 1.4 2.5v.6h5v-.6c0-1 .6-1.9 1.4-2.5A6.5 6.5 0 0 0 12 2.5Z";
const BULB_BASE = "M9.5 19.3h5M10.5 21.6h3";
const BULB_GLINT = "M9.6 9.2a2.6 2.6 0 0 1 2-2.4";
const HEART = "M12 20.5C6 16.6 3 13.3 3 9.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 9 2.4c0 3.9-3 7.2-9 11.1Z";
const HEART_BAR = "M9 12.5h6";

/**
 * Builds a token icon on a 24×24 grid, drawn as an outline in `currentColor`. The body path has the class
 * `gg-token-icon__body` and the extra marks `gg-token-icon__mark`, so the CSS can fill the body and show the marks
 * when the token is unused (`.gg-token` in `theme/components.css`).
 */
function tokenIcon(name: string, body: string, rest: string[], marks: string[]): IconComponent {
  const TokenIcon: IconComponent = ({ color = "currentColor", size = "1em", title, className, ...props }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path className="gg-token-icon__body" d={body} />
      {rest.map((d) => (
        <path key={d} d={d} />
      ))}
      {marks.map((d) => (
        <path key={d} className="gg-token-icon__mark" d={d} />
      ))}
    </svg>
  );
  TokenIcon.displayName = name;
  return TokenIcon;
}

/** A light bulb: one hint. Its glint shows only on an unused hint token. */
export const HintIcon = tokenIcon("HintIcon", BULB, [BULB_BASE], [BULB_GLINT]);

/** A heart: one wrong guess allowed. Its bar shows only on an unused Easy free life. */
export const LifeIcon = tokenIcon("LifeIcon", HEART, [], [HEART_BAR]);
