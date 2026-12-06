import { ClockIcon } from "./icons";

/**
 * Something that can't be tapped, such as a countdown: a clock and muted mono text. It has no role and is not a
 * live region, because countdowns tick every second and must not be announced.
 */
export function StatusLine({
  children,
  ...rest
}: Omit<React.HTMLAttributes<HTMLParagraphElement>, "className" | "role" | "tabIndex">): React.JSX.Element {
  return (
    <p className="gg-status-line" {...rest}>
      <ClockIcon aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
