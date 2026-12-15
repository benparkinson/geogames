import { useEffect, useRef } from "react";
import { useMessages } from "../i18n/useMessages";
import { Button } from "./Button";
import { CloseIcon } from "./icons";

/**
 * A modal built on the native `<dialog>`: the browser traps focus, closes it on Escape and makes the page behind
 * inert. `onClose` runs however it closes (Escape, the button or the backdrop).
 */
export function Dialog({
  title,
  onClose,
  children,
  closeLabel,
  variant = "centre",
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  closeLabel?: string;
  /** A sheet is pinned to the bottom, full width, with a � in its header instead of a close button. */
  variant?: "centre" | "sheet";
}): React.JSX.Element {
  const m = useMessages().common;
  const closeText = closeLabel ?? m.close;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog === null || dialog.open) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }, []);
  return (
    <dialog
      ref={ref}
      className={variant === "sheet" ? "gg-dialog gg-dialog--sheet" : "gg-dialog"}
      aria-labelledby="gg-dialog-title"
      onClose={onClose}
      onCancel={onClose}
      onClick={variant === "sheet" ? (event) => event.target === ref.current && onClose() : undefined}
    >
      {variant === "sheet" ? (
        <div className="gg-dialog__header">
          <h2 id="gg-dialog-title" className="gg-dialog__title">
            {title}
          </h2>
          <button type="button" className="gg-dialog__x" aria-label={closeText} onClick={onClose}>
            <CloseIcon aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          <h2 id="gg-dialog-title" className="gg-dialog__title">
            {title}
          </h2>
          {children}
          <Button variant="primary" className="gg-dialog__close" onClick={onClose}>
            {closeText}
          </Button>
        </>
      )}
      {variant === "sheet" && children}
    </dialog>
  );
}
