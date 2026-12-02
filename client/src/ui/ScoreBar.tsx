import { MAX_ROUND_POINTS } from "../games/common/scoring";

/**
 * A round's points as one track filled in proportion, out of 20. `data-full` marks a round that kept every point.
 * With `animate` the fill grows from empty (CSS only); the final width is always set.
 */
export function ScoreBar({
  points,
  animate = false,
  className,
}: {
  points: number;
  animate?: boolean;
  className?: string;
}): React.JSX.Element {
  const clamped = Math.min(Math.max(points, 0), MAX_ROUND_POINTS);
  return (
    <div
      className={["gg-score-bar", className].filter(Boolean).join(" ")}
      role="img"
      aria-label={`${clamped} of ${MAX_ROUND_POINTS} points`}
      data-full={clamped === MAX_ROUND_POINTS || undefined}
      data-animate={animate || undefined}
    >
      <span
        className="gg-score-bar__fill"
        style={{ "--gg-score-fill": `${(clamped / MAX_ROUND_POINTS) * 100}%` } as React.CSSProperties}
      />
    </div>
  );
}
