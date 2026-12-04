import { localDateString } from "../api/daily";
import { formatCountdown, secondsToNextDaily } from "./countdown";
import { useNowSeconds } from "./useNowSeconds";

/** "Next daily in h:mm:ss", or after midnight a link to the new day's challenge. Nothing while pre-rendering. */
export default function NextDaily({ date }: { date: string }): React.JSX.Element | null {
  const nowSeconds = useNowSeconds();
  if (nowSeconds === null) return null;
  const now = new Date(nowSeconds * 1000);
  if (localDateString(now) > date) {
    return (
      <p className="gg-next-daily">
        Today&apos;s challenge is ready {/* A full page load, so DailyPage reads the new date. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/daily">Play it</a>
      </p>
    );
  }
  return (
    <p className="gg-next-daily" data-countdown>
      Next daily in <span className="gg-mono">{formatCountdown(secondsToNextDaily(now))}</span>
    </p>
  );
}
