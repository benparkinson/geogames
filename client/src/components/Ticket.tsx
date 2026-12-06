import { DailyIcon, FriendChallengeIcon } from "../ui/icons";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A date as `Sun 22 Nov 2026`. */
export function ticketDate(date: Date): string {
  return `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

const VARIANTS = {
  daily: { Icon: DailyIcon, label: "Daily challenge" },
  friend: { Icon: FriendChallengeIcon, label: "Friend challenge" },
};

/**
 * A card with a header strip and a body; the card's actions go in the body. `variant` sets the strip's look,
 * icon and default title: the highlighter and calendar mean the daily challenge, and a friend's challenge has
 * its own. `meta` is the mono text at the end of the strip (the daily's date, which is null while
 * pre-rendering, as it comes from the clock). `stripTag` is "h1" on the pages whose title the strip is.
 */
export default function Ticket({
  variant = "daily",
  meta = null,
  label = VARIANTS[variant].label,
  stripTag: Strip = "div",
  children,
}: {
  variant?: keyof typeof VARIANTS;
  meta?: string | null;
  label?: string;
  stripTag?: "div" | "h1";
  children: React.ReactNode;
}): React.JSX.Element {
  const { Icon } = VARIANTS[variant];
  return (
    <div className="gg-ticket" data-variant={variant}>
      <div className="gg-ticket__strip">
        <Strip className="gg-ticket__label">
          <Icon aria-hidden="true" /> {label}
        </Strip>
        {meta !== null && <span className="gg-mono gg-ticket__meta">{meta}</span>}
      </div>
      <div className="gg-ticket__body">{children}</div>
    </div>
  );
}
