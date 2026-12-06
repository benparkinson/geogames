/**
 * The top of a results screen: the title, the big score with "out of N" and a tag. The tag's `highlight` is
 * marked ("1st of 3"), its `rest` is plain ("on this game"). Either can be left out.
 */
export default function ScoreHead({
  title,
  score,
  maxScore,
  tag,
}: {
  /** The game's name; left out where the screen has its own heading. */
  title?: string;
  score: number;
  maxScore: number;
  tag?: { highlight?: string; rest?: string } | null;
}): React.JSX.Element {
  return (
    <section className="gg-score-head" aria-label="Your score">
      {title && <h1 className="gg-score-head__title">{title}</h1>}
      <div className="gg-score-head__body">
        <span className="gg-score-head__score">{score}</span>
        <span className="gg-score-head__side">
          <span className="gg-score-head__max gg-mono">out of {maxScore}</span>
          {tag && (
            <span className="gg-score-head__tag">
              {tag.highlight && <mark className="gg-mark">{tag.highlight}</mark>}
              {tag.rest && (tag.highlight ? ` ${tag.rest}` : tag.rest)}
            </span>
          )}
        </span>
      </div>
    </section>
  );
}
