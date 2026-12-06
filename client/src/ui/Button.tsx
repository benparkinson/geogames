import { NextIcon } from "./icons";

export type ButtonVariant = "primary" | "secondary" | "hint" | "danger" | "quiet";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  pill?: boolean;
  /** A card's main action: the label at the start and an arrow at the end. */
  arrow?: boolean;
  className?: string;
}

/**
 * The class string for a button. Use it directly on links and other elements that look like buttons (with
 * `arrow`, they add the `NextIcon` themselves).
 */
export function buttonClass({
  variant = "secondary",
  size = "md",
  block,
  pill,
  arrow,
  className,
}: ButtonStyleOptions = {}): string {
  return [
    "gg-btn",
    "gg-btn--" + variant,
    size !== "md" && "gg-btn--" + size,
    block && "gg-btn--block",
    pill && "gg-btn--pill",
    arrow && "gg-btn--arrow",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  Omit<ButtonStyleOptions, "className"> & { ref?: React.Ref<HTMLButtonElement> };

export function Button({
  variant,
  size,
  block,
  pill,
  arrow,
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps): React.JSX.Element {
  return (
    <button type={type} className={buttonClass({ variant, size, block, pill, arrow, className })} {...rest}>
      {arrow ? (
        <>
          <span className="gg-btn__label">{children}</span>
          <NextIcon aria-hidden="true" />
        </>
      ) : (
        children
      )}
    </button>
  );
}
