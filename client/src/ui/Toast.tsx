import { useMessages } from "../i18n/useMessages";
import { Button } from "./Button";
import { CloseIcon } from "./icons";

/** A small message fixed at the top of the screen, with an optional action and a close button. */
export function Toast({
  onDismiss,
  action,
  children,
}: {
  onDismiss: () => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}): React.JSX.Element {
  const m = useMessages().common;
  return (
    <div role="status" className="gg-toast">
      <span>{children}</span>
      {action}
      <Button variant="quiet" size="sm" aria-label={m.dismiss} onClick={onDismiss}>
        <CloseIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
