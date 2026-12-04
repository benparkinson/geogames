import type { Difficulty } from "../../api/types";
import { HintIcon, LifeIcon } from "../../ui/icons";
import { freeGuesses, HINT_COST, WRONG_GUESS_COST } from "./scoring";

type TokenKind = "hint" | "life" | "free";

/** One group of tokens, `left` of them not spent: the spent ones are the outlines on the right. */
function TokenGroup({
  kind,
  count,
  left,
  label,
  lastLeft = false,
  banked = 0,
  tag,
}: {
  kind: TokenKind;
  count: number;
  left: number;
  label: string;
  /** The one unused token is the round's last: it is marked as a warning. */
  lastLeft?: boolean;
  /** How many of the unspent tokens, from the left, have been turned into points. */
  banked?: number;
  /** The points shown after the group, for its banked tokens. */
  tag?: number;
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
          data-state={i >= left ? "spent" : i < banked ? "banked" : "unused"}
          data-last={lastLeft && i === left - 1 ? "true" : undefined}
        />
      ))}
      {tag !== undefined && (
        <span aria-hidden="true" className="round-tokens__tag gg-mono" data-testid={`${kind}-tag`}>
          +{tag}
        </span>
      )}
    </span>
  );
}

function points(cost: number): string {
  return cost === 1 ? "1 point" : `${cost} points`;
}

/** A group's name on a finished round: what the tokens left earned, or only how many were left. */
function finishedLabel(left: number, count: number, one: string, many: string, cost: number, earned: boolean): string {
  if (earned && left > 0) return `${left} ${left === 1 ? one : many} left, ${points(left * cost)}`;
  return `${left} of ${count} ${count === 1 ? one : many} left`;
}

/**
 * The round's hints and lives as tokens. Hints are bulbs worth 2 each, lives hearts worth 1 each; on Easy, the free lives (blue hearts, worth nothing) come first and are used first. A spent
 * token stays in place as an outline, from the right of its group. A solved round turns the others into points: they are "banked", drawn filled, with the points after their group.
 */
export default function RoundTokens({
  hintCount,
  hintsUsed,
  guessLimit,
  wrongGuesses,
  difficulty,
  finished = false,
  earned = false,
  hintsBanked,
  livesBanked,
  hintsTag,
  livesTag,
}: {
  hintCount: number;
  hintsUsed: number;
  /** The round's whole limit of wrong guesses, Easy's free ones included. */
  guessLimit: number;
  wrongGuesses: number;
  difficulty: Difficulty;
  /** A finished round's row: just the tokens, not the live status of the round. */
  finished?: boolean;
  /** The finished round was solved, so the tokens left are worth points. */
  earned?: boolean;
  hintsBanked?: number;
  livesBanked?: number;
  hintsTag?: number;
  livesTag?: number;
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
            label={
              finished
                ? finishedLabel(hintsLeft, hintCount, "hint", "hints", HINT_COST, earned)
                : `${hintsLeft} of ${hintCount} ${hintCount === 1 ? "hint" : "hints"} left, ${points(HINT_COST)} each`
            }
            banked={hintsBanked}
            tag={hintsTag}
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
            label={
              finished
                ? finishedLabel(livesLeft, lives, "life", "lives", WRONG_GUESS_COST, earned)
                : `${livesLeft} of ${lives} ${lives === 1 ? "life" : "lives"} left, ${points(WRONG_GUESS_COST)} each`
            }
            banked={livesBanked}
            tag={livesTag}
          />
        </span>
      </span>
    </div>
  );
}
