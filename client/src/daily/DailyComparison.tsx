import { useDailyScore } from "../api/daily";
import type { Difficulty } from "../api/types";
import { MIN_PLAYERS, scoreBucket, topPercent } from "./dailyScore";

/** Who the average is of, when it isn't the Normal leaderboard. */
const LEADERBOARD_NAMES: Record<Difficulty, string> = {
  EASY: " (Easy players)",
  NORMAL: "",
  HARD: " (Hard mode players)",
};

/** The lower bound of each of the 11 bands; the last is a perfect score. */
function bandLabel(bucket: number, maxScore: number): string {
  return String(Math.round((bucket * maxScore) / 10));
}

function bandRange(bucket: number, maxScore: number): string {
  if (bucket === 10) return `${maxScore} (perfect)`;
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
 * Where the player stands among everyone who finished the day's challenge ("Top 34%", at bucket level), or null
 * while loading, on an error and below `MIN_PLAYERS`.
 */
export function useDailyStanding(date: string, difficulty: Difficulty, score: number): { topPercent: number } | null {
  const data = shownData(useDailyScore(date, difficulty).data);
  if (data === undefined) return null;
  const mine = scoreBucket(score, data.maxScore);
  return { topPercent: topPercent(data.buckets, mine, data.players) };
}

/**
 * The distribution of the day's scores, with the average and the player's own band marked. It renders nothing while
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
  const { buckets, players, maxScore, averageScore } = data;
  const mine = scoreBucket(score, maxScore);
  const tallest = Math.max(...buckets, 1);
  const percentOf = (count: number) => Math.round((100 * count) / players);
  const alt =
    `Scores today: ` +
    buckets.map((count, i) => `${bandRange(i, maxScore)}: ${percentOf(count)}%`).join(", ") +
    `. Your band: ${bandRange(mine, maxScore)}.`;
  return (
    <figure className="gg-daily-comparison">
      <figcaption className="gg-daily-comparison__caption">
        <span>Everyone&apos;s scores today</span>
        <span className="gg-mono">
          average {averageScore!.toFixed(1)}
          {LEADERBOARD_NAMES[difficulty]}
        </span>
      </figcaption>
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
            <span key={i}>{i === mine && <mark className="gg-mark">you</mark>}</span>
          ))}
        </div>
      </div>
    </figure>
  );
}
