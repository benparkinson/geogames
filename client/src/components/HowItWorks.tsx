import { fill } from "../i18n/fill";
import { useMessages } from "../i18n/useMessages";
import { correctPoints, HINT_COST, WRONG_GUESS_COST } from "../games/common/scoring";
import { HintIcon, LifeIcon } from "../ui/icons";

/** Every game has as many: the backend's `GameType.hintCount`. */
const HINT_COUNT = 3;
const NORMAL_LIVES = 5;

/** How a round scores at Normal, under a heading. `children` goes between the two, to describe the game. */
export default function HowItWorks({
  heading,
  children,
}: {
  heading: string;
  children?: React.ReactNode;
}): React.JSX.Element {
  const m = useMessages().howItWorks;
  return (
    <>
      <h2 className="gg-page__section">{heading}</h2>
      {children}
      <p>{fill(m.correct, { points: <strong>{correctPoints(HINT_COUNT, NORMAL_LIVES)}</strong> })}</p>
      <ul className="gg-scoring" aria-label={m.bonusList}>
        <li className="gg-scoring__row">
          <HintIcon aria-hidden="true" className="gg-token" data-kind="hint" data-state="unused" />
          <span className="gg-scoring__what">{m.eachHint}</span>
          <span className="gg-scoring__bonus">+{HINT_COST}</span>
        </li>
        <li className="gg-scoring__row">
          <LifeIcon aria-hidden="true" className="gg-token" data-kind="life" data-state="unused" />
          <span className="gg-scoring__what">{m.eachLife}</span>
          <span className="gg-scoring__bonus">+{WRONG_GUESS_COST}</span>
        </li>
      </ul>
      <p>{m.wrong}</p>
    </>
  );
}
