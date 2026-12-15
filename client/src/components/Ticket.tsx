import { en } from "../i18n/messages/en";
import { useMessages } from "../i18n/useMessages";
import { DailyIcon, FriendChallengeIcon } from "../ui/icons";

/** A date as `Sun 22 Nov 2026`, with the day and month names of `names` (English unless given). */
export function ticketDate(
  date: Date,
  names: { days: readonly string[]; months: readonly string[] } = en.date,
): string {
  return `${names.days[date.getDay()]} ${date.getDate()} ${names.months[date.getMonth()]} ${date.getFullYear()}`;
}

const VARIANTS = {
  daily: { Icon: DailyIcon },
  friend: { Icon: FriendChallengeIcon },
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
  label,
  stripTag: Strip = "div",
  children,
}: {
  variant?: keyof typeof VARIANTS;
  meta?: string | null;
  label?: string;
  stripTag?: "div" | "h1";
  children: React.ReactNode;
}): React.JSX.Element {
  const m = useMessages().ticket;
  const { Icon } = VARIANTS[variant];
  return (
    <div className="gg-ticket" data-variant={variant}>
      <div className="gg-ticket__strip">
        <Strip className="gg-ticket__label">
          <Icon aria-hidden="true" /> {label ?? m[variant]}
        </Strip>
        {meta !== null && <span className="gg-mono gg-ticket__meta">{meta}</span>}
      </div>
      <div className="gg-ticket__body">{children}</div>
    </div>
  );
}
