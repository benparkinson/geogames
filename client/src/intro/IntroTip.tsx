import { useState } from "react";
import { Button } from "../ui/Button";
import { Notice } from "../ui/Notice";
import { INTRO_TIPS } from "./introTips";

/** The intro round's tip, shown until it is closed. Closing is remembered only while the round is on screen. */
export default function IntroTip({ round }: { round: number }): React.JSX.Element | null {
  const [closed, setClosed] = useState(false);
  const tip = INTRO_TIPS[round];
  if (closed || tip === undefined) {
    return null;
  }
  return (
    <Notice tone="info" className="gg-intro-tip">
      <p>{tip}</p>
      <Button variant="quiet" size="sm" onClick={() => setClosed(true)}>
        Got it
      </Button>
    </Notice>
  );
}
