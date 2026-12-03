import type { Difficulty } from "../../api/types";
import { HintIcon, LifeIcon } from "../../ui/icons";
import { freeGuesses, HINT_COST, WRONG_GUESS_COST } from "./scoring";

type TokenKind = "hint" | "life" | "free";

/** One group of tokens, `left` of them unused: the spent ones are the outlines on the right. */
function TokenGroup({
  kind,
  count,
  left,
  label,
  lastLeft = false,
}: {
  kind: TokenKind;
  count: number;
  left: number;
  label: string;
  /** The one unused token is the round's last: it is marked as a warning. */
  lastLeft?: boolean;
}) {
  const Icon = kind === "hint" ? HintIcon : LifeIcon;
  return (
    <span role="img" aria-label={label} className="round-tokens__group" data-kind={kind}>
      {Array.from({ length: count }, (_, i) => (
        <Icon
          key={i}
          aria-hidden="true"
          className="gg-token"
          data-kind={kind}
          data-state={i < left ? "unused" : "spent"}
          data-last={lastLeft && i === left - 1 ? "true" : undefined}
        />
      ))}
    </span>
  );
}

function points(cost: number): string {
  return cost === 1 ? "1 point" : `${cost} points`;
}

/**
 * The round's hints and lives as tokens. Hints are bulbs worth 2 each, lives hearts worth 1 each; on Easy, the free lives (blue hearts, worth nothing) come first and are used first. A spent
 * token stays in place as an outline, from the right of its group.
 */
export default function RoundTokens({
  hintCount,
  hintsUsed,
  guessLimit,
  wrongGuesses,
  difficulty,
  finished = false,
}: {
  hintCount: number;
  hintsUsed: number;
  /** The round's whole limit of wrong guesses, Easy's free ones included. */
  guessLimit: number;
  wrongGuesses: number;
  difficulty: Difficulty;
  /** A finished round's row: just the tokens, not the live status of the round. */
  finished?: boolean;
}): React.JSX.Element {
  const free = Math.min(freeGuesses(difficulty), guessLimit);
  const lives = guessLimit - free;
  const freeLeft = Math.max(0, free - wrongGuesses);
  const livesLeft = Math.max(0, lives - Math.max(0, wrongGuesses - free));
  const hintsLeft = Math.max(0, hintCount - hintsUsed);
  // A round that only ever allowed one wrong guess starts on its last life, so it gets no warning.
  const lastLife = !finished && guessLimit > 1 && freeLeft + livesLeft === 1;

  return (
    <div
      data-testid={finished ? undefined : "round-status"}
      className="round-tokens"
      role={finished ? undefined : "status"}
    >
      <span className="round-tokens__groups">
        {hintCount > 0 && (
          <TokenGroup
            kind="hint"
            count={hintCount}
            left={hintsLeft}
            label={`${hintsLeft} of ${hintCount} ${hintCount === 1 ? "hint" : "hints"} left, ${points(HINT_COST)} each`}
          />
        )}
        <span className="round-tokens__lives">
          {free > 0 && (
            <TokenGroup kind="free" count={free} left={freeLeft} label={`${freeLeft} of ${free} free lives left`} />
          )}
          <TokenGroup
            kind="life"
            count={lives}
            left={livesLeft}
            lastLeft={lastLife}
            label={`${livesLeft} of ${lives} ${lives === 1 ? "life" : "lives"} left, ${points(WRONG_GUESS_COST)} each`}
          />
        </span>
      </span>
    </div>
  );
}
