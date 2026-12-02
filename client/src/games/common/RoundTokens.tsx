import type { Difficulty } from "../../api/types";
import { HintIcon, LifeIcon } from "../../ui/icons";
import { CORRECT_ANSWER } from "./Model";
import { freeGuesses, HINT_COST, roundPoints, WRONG_GUESS_COST } from "./scoring";

type TokenKind = "hint" | "life" | "free";

/** One group of tokens, `left` of them unused: the spent ones are the outlines on the right. */
function TokenGroup({ kind, count, left, label }: { kind: TokenKind; count: number; left: number; label: string }) {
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
        />
      ))}
    </span>
  );
}

function points(cost: number): string {
  return cost === 1 ? "1 point" : `${cost} points`;
}

/**
 * The round's hints and lives as tokens, and what a correct answer is worth now. Hints are bulbs worth 2 each, lives
 * hearts worth 1 each; on Easy, the free lives (blue hearts, worth nothing) come first and are used first. A spent
 * token stays in place as an outline, from the right of its group.
 */
export default function RoundTokens({
  hintCount,
  hintsUsed,
  guessLimit,
  wrongGuesses,
  difficulty,
  hideWorth = false,
}: {
  hintCount: number;
  hintsUsed: number;
  /** The round's whole limit of wrong guesses, Easy's free ones included. */
  guessLimit: number;
  wrongGuesses: number;
  difficulty: Difficulty;
  /** A finished round's row: just the tokens, with no "worth" and not the live status of the round. */
  hideWorth?: boolean;
}): React.JSX.Element {
  const free = Math.min(freeGuesses(difficulty), guessLimit);
  const lives = guessLimit - free;
  const freeLeft = Math.max(0, free - wrongGuesses);
  const livesLeft = Math.max(0, lives - Math.max(0, wrongGuesses - free));
  const hintsLeft = Math.max(0, hintCount - hintsUsed);
  const worth = roundPoints(CORRECT_ANSWER, hintsUsed, wrongGuesses, free);

  return (
    <div
      data-testid={hideWorth ? undefined : "round-status"}
      className="round-tokens"
      role={hideWorth ? undefined : "status"}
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
            label={`${livesLeft} of ${lives} ${lives === 1 ? "life" : "lives"} left, ${points(WRONG_GUESS_COST)} each`}
          />
        </span>
      </span>
      {!hideWorth && (
        <span className="round-tokens__worth">
          worth <span className="round-tokens__points gg-mono">{worth}</span>
        </span>
      )}
    </div>
  );
}
