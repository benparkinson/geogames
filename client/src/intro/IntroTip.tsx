import { useState } from "react";
import { useMessages } from "../i18n/useMessages";
import { Button } from "../ui/Button";
import { Notice } from "../ui/Notice";

/** The intro round's tip, shown until it is closed. Closing is remembered only while the round is on screen. */
export default function IntroTip({ round }: { round: number }): React.JSX.Element | null {
  const m = useMessages().intro;
  const [closed, setClosed] = useState(false);
  const tip: string | undefined = m.tips[round];
  if (closed || tip === undefined) {
    return null;
  }
  return (
    <Notice tone="info" className="gg-intro-tip">
      <p>{tip}</p>
      <Button variant="quiet" size="sm" onClick={() => setClosed(true)}>
        {m.gotIt}
      </Button>
    </Notice>
  );
}
