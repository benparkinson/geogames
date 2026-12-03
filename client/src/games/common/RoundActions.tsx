import { useEffect, useRef, useState } from "react";
import { Button } from "../../ui";
import { HintConfig } from "./hints";
import { HINT_COST } from "./scoring";

/** The hint and give-up text actions. Giving up asks for a second tap, which lapses after a few seconds. */
export default function RoundActions({
  hints,
  hintCount,
  hintsUsed,
  onHint,
  onGiveUp,
}: {
  hints: HintConfig;
  hintCount: number;
  hintsUsed: number;
  onHint: () => void;
  onGiveUp: () => void;
}): React.JSX.Element {
  const [confirmReveal, setConfirmReveal] = useState(false);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (revealTimer.current) {
        clearTimeout(revealTimer.current);
      }
    };
  }, []);

  function handleRevealClick() {
    if (!confirmReveal) {
      setConfirmReveal(true);
      revealTimer.current = setTimeout(() => setConfirmReveal(false), 3000);
      return;
    }
    // Set by the first tap, which is the only way to reach the second.
    clearTimeout(revealTimer.current);
    setConfirmReveal(false);
    onGiveUp();
  }

  const hintsLeft = hintCount - hintsUsed;
  const hintTitle = hintsLeft > 0 ? hints.description : "No hints left";

  return (
    <div className="round-actions">
      <span title={hintTitle}>
        <Button variant="secondary" onClick={onHint} disabled={hintsLeft <= 0}>
          {hintsLeft > 0 ? (
            // One element: the button spaces its children apart, which would split the label and its underline.
            <span>
              Use a hint <span className="round-actions__cost">(−{HINT_COST})</span>
            </span>
          ) : (
            "No hints left"
          )}
        </Button>
      </span>
      <Button variant="quiet" onClick={handleRevealClick}>
        {/* Both labels share one grid cell and only one shows, so the button is always as wide as the longer one.
            Widening on the first tap could wrap it onto a new line, out of the panel's scrolled view on a phone. */}
        <span className="round-actions__reveal-label">
          <span aria-hidden={confirmReveal ? true : undefined}>Give up</span>
          <span aria-hidden={confirmReveal ? undefined : true}>Tap again to give up</span>
        </span>
      </Button>
    </div>
  );
}
