import { useMessages, type Messages } from "../i18n/useMessages";
import { useDailyScore } from "../api/daily";
import type { Difficulty } from "../api/types";
import { MIN_PLAYERS, scoreBucket, topPercent } from "./dailyScore";

/** Whose scores the chart shows, when it isn't the Normal leaderboard (for the alt text). */
function leaderboardName(m: Messages["daily"], difficulty: Difficulty): string {
  return difficulty === "EASY" ? m.easyPlayers : difficulty === "HARD" ? m.hardPlayers : "";
}

/** The lower bound of each of the 11 bands; the last is a perfect score. */
function bandLabel(bucket: number, maxScore: number): string {
  return String(Math.round((bucket * maxScore) / 10));
}

function bandRange(m: Messages["daily"], bucket: number, maxScore: number): string {
  if (bucket === 10) return m.perfect(maxScore);
  const low = Math.round((bucket * maxScore) / 10);
  const high = Math.round(((bucket + 1) * maxScore) / 10) - 1;
  return `${low}–${high}`;
}

type DailyScoreData = NonNullable<ReturnType<typeof useDailyScore>["data"]>;

/** The day's scores once enough players finished it: the comparison is an extra, so anything else is `undefined`. */
function shownData(data: ReturnType<typeof useDailyScore>["data"]): DailyScoreData | undefined {
  return data !== undefined && data.averageScore !== null && data.players >= MIN_PLAYERS ? data : undefined;
}

/**
 * Where the player stands among everyone who finished the day's challenge ("Top 34%", estimated from the bands), or null
 * while loading, on an error and below `MIN_PLAYERS`.
 */
export function useDailyStanding(date: string, difficulty: Difficulty, score: number): { topPercent: number } | null {
  const data = shownData(useDailyScore(date, difficulty).data);
  if (data === undefined) return null;
  return { topPercent: topPercent(data.buckets, score, data.maxScore, data.players) };
}

/**
 * The distribution of the day's scores, with the player's own band marked. It renders nothing while
 * loading, on an error and below `MIN_PLAYERS`. `height` is the bars' height in px.
 */
export default function DailyComparison({
  date,
  difficulty,
  score,
  height = 90,
}: {
  date: string;
  difficulty: Difficulty;
  score: number;
  height?: 90 | 60;
}): React.JSX.Element {
  const data = shownData(useDailyScore(date, difficulty).data);
  return (
    <div aria-live="polite">
      {data !== undefined && <Comparison data={data} difficulty={difficulty} score={score} height={height} />}
    </div>
  );
}

function Comparison({
  data,
  difficulty,
  score,
  height,
}: {
  data: DailyScoreData;
  difficulty: Difficulty;
  score: number;
  height: number;
}): React.JSX.Element {
  const m = useMessages().daily;
  const { buckets, players, maxScore } = data;
  const mine = scoreBucket(score, maxScore);
  const tallest = Math.max(...buckets, 1);
  const percentOf = (count: number) => Math.round((100 * count) / players);
  const alt = m.chartAlt(
    leaderboardName(m, difficulty),
    buckets.map((count, i) => m.band(bandRange(m, i, maxScore), percentOf(count))).join(", "),
    bandRange(m, mine, maxScore),
  );
  return (
    <figure className="gg-daily-comparison">
      <div role="img" aria-label={alt}>
        <div className="gg-daily-chart" aria-hidden="true" style={{ height }}>
          {buckets.map((count, i) => (
            <div key={i} className="gg-daily-chart__column">
              <div
                className="gg-daily-chart__bar"
                data-mine={i === mine ? "true" : "false"}
                style={{ height: `${Math.max(2, (100 * count) / tallest)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="gg-daily-chart__axis gg-mono" aria-hidden="true">
          {buckets.map((_, i) => (
            <span key={i}>{i % 2 === 0 ? bandLabel(i, maxScore) : ""}</span>
          ))}
        </div>
        <div className="gg-daily-chart__axis" aria-hidden="true">
          {buckets.map((_, i) => (
            <span key={i}>{i === mine && <mark className="gg-mark">{m.you}</mark>}</span>
          ))}
        </div>
      </div>
    </figure>
  );
}
