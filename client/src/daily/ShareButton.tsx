import { useEffect, useId, useRef, useState } from "react";
import { useMessages } from "../i18n/useMessages";
import { Button, type ButtonVariant } from "../ui";
import { ShareIcon } from "../ui/icons";

const COPIED_MS = 2000;

/** A touch device with a share sheet: sharing there beats copying. */
function prefersShareSheet(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

/**
 * One button. On a touch device it opens the share sheet; elsewhere it copies the share text and briefly says so. `navigator.clipboard` needs a secure context and a click, so it is called straight from
 * the handler. If it is missing or refuses, the text is shown selected so the player can copy it by hand.
 */
export default function ShareButton({
  text,
  label,
  copiedLabel,
  variant = "primary",
}: {
  text: string;
  variant?: ButtonVariant;
  /** What the copy button says before it is clicked. */
  label?: string;
  /** What it briefly says after copying. */
  copiedLabel?: string;
}): React.JSX.Element {
  const m = useMessages().daily;
  const textareaId = useId();
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (manual) textarea.current?.select();
  }, [manual]);

  function copy(): void {
    if (prefersShareSheet()) {
      // Cancelling the share sheet rejects, which is not an error worth showing.
      navigator.share({ text }).catch(() => {});
      return;
    }
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setManual(true);
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => {
        setManual(false);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), COPIED_MS);
      },
      () => setManual(true),
    );
  }

  return (
    <div className="gg-share">
      <Button variant={variant} onClick={copy}>
        {/* Both labels share one grid cell, so the button keeps the wider width while the other is hidden. */}
        <span className="gg-share__labels">
          <span style={{ visibility: copied ? "hidden" : "visible" }}>
            <ShareIcon aria-hidden="true" /> {label ?? m.copyResult}
          </span>
          <span style={{ visibility: copied ? "visible" : "hidden" }}>{copiedLabel ?? m.copied}</span>
        </span>
      </Button>
      {manual && (
        <div className="gg-share__manual">
          <label htmlFor={textareaId} className="gg-share__label gg-text-muted">
            {m.copyThis}
          </label>
          <textarea
            id={textareaId}
            ref={textarea}
            readOnly
            rows={5}
            className="gg-input gg-share__text"
            value={text}
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
      )}
    </div>
  );
}
