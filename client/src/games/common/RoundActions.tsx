import { useEffect, useRef, useState } from "react";
import { Button } from "../../ui";
import { useMessages } from "../../i18n/useMessages";
import { HintConfig } from "./hints";
import { HINT_COST } from "./scoring";

/** Runs `action` on the second tap. The first one only arms it, and that lapses after a few seconds. */
function useSecondTap(action: () => void): [boolean, () => void] {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  function tap() {
    if (!armed) {
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    // Set by the first tap, which is the only way to reach the second.
    clearTimeout(timer.current);
    setArmed(false);
    action();
  }

  return [armed, tap];
}

/* Both labels share one grid cell and only one shows, so a button is always as wide as the longer one.
   Widening on the first tap could wrap it onto a new line, out of the panel's scrolled view on a phone. */
function TapAgainLabel({ armed, idle, confirm }: { armed: boolean; idle: React.ReactNode; confirm: string }) {
  return (
    <span className="round-actions__tap-label">
      <span aria-hidden={armed ? true : undefined}>{idle}</span>
      <span aria-hidden={armed ? undefined : true}>{confirm}</span>
    </span>
  );
}

/** The hint and give-up text actions. Each asks for a second tap, which lapses after a few seconds. */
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
  const m = useMessages().round;
  const [confirmHint, tapHint] = useSecondTap(onHint);
  const [confirmReveal, tapReveal] = useSecondTap(onGiveUp);

  const hintsLeft = hintCount - hintsUsed;
  const hintTitle = hintsLeft > 0 ? hints.description : m.noHints;

  return (
    <div className="round-actions">
      <span title={hintTitle}>
        <Button variant="secondary" onClick={tapHint} disabled={hintsLeft <= 0}>
          {hintsLeft > 0 ? (
            <TapAgainLabel
              armed={confirmHint}
              idle={
                <>
                  {m.useHint} <span className="round-actions__cost">(−{HINT_COST})</span>
                </>
              }
              confirm={m.tapHint}
            />
          ) : (
            m.noHints
          )}
        </Button>
      </span>
      <Button variant="quiet" onClick={tapReveal}>
        <TapAgainLabel armed={confirmReveal} idle={m.giveUp} confirm={m.tapGiveUp} />
      </Button>
    </div>
  );
}
