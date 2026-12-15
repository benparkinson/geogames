import { fill } from "../i18n/fill";
import { useMessages } from "../i18n/useMessages";
import { localDateString } from "../api/daily";
import { formatCountdown, secondsToNextDaily } from "./countdown";
import { useNowSeconds } from "./useNowSeconds";

/** "Next daily in h:mm:ss", or after midnight a link to the new day's challenge. Nothing while pre-rendering. */
export default function NextDaily({ date }: { date: string }): React.JSX.Element | null {
  const m = useMessages().daily;
  const nowSeconds = useNowSeconds();
  if (nowSeconds === null) return null;
  const now = new Date(nowSeconds * 1000);
  if (localDateString(now) > date) {
    return (
      <p className="gg-next-daily">
        {m.ready} {/* A full page load, so DailyPage reads the new date. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/daily">{m.playIt}</a>
      </p>
    );
  }
  return (
    <p className="gg-next-daily" data-countdown>
      {fill(m.nextIn, { time: <span className="gg-mono">{formatCountdown(secondsToNextDaily(now))}</span> })}
    </p>
  );
}
