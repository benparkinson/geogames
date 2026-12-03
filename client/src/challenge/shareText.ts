import { SITE_NAME, SITE_URL } from "../siteName";
import { OUTCOME_STYLES } from "../games/common/outcome";
import type { DailyResult } from "../daily/dailyStorage";
import type { Difficulty } from "../api/types";
import { DIFFICULTY_LABEL } from "../games/common/difficultyLabel";

/*
 * The spoiler-free texts a player copies about a challenge: never an answer, and the link is always the challenge's,
 * never a game's. In all of them `gameTitle` names the type of the challenge's rounds, and is null for a Mixed game,
 * which names none. Full marks can't be beaten, only matched, so a text inviting someone to beat full marks asks them
 * to match it instead.
 */

/** The invitation sent before playing, so with no score: what the challenge is and the link. */
export function challengeInviteText(
  gameTitle: string | null,
  roundCount: number,
  difficulty: Difficulty,
  challengeId: string,
): string {
  return [challengeInviteLine(gameTitle, roundCount, difficulty), challengeLink(challengeId)].join("\n");
}

/** The first line of `challengeInviteText`. Normal goes unsaid. */
export function challengeInviteLine(gameTitle: string | null, roundCount: number, difficulty: Difficulty): string {
  const rounds = `${roundCount} ${roundCount === 1 ? "round" : "rounds"}`;
  const on = DIFFICULTY_LABEL[difficulty].map((label) => ` on ${label}`).join("");
  return `I've set you a ${challengeName(gameTitle)}: ${rounds}${on}. Can you beat me?`;
}

/** The invitation from whoever made the challenge: their score, one emoji per round and the link. */
export function challengeShareText(result: DailyResult, gameTitle: string | null, challengeId: string): string {
  const game = gameTitle ? `a ${gameTitle} game` : "a game";
  const invitation = isFullMarks(result)
    ? `I got full marks in ${game} of ${SITE_NAME}, can you match it?`
    : `I just played ${game} of ${SITE_NAME}, can you beat my score?`;
  return [invitation, scoreLine(result), emojiRow(result), challengeLink(challengeId)].join("\n");
}

/**
 * What a challenger sends back to whoever sent them the link: whether they beat the score they were set, their
 * place, one emoji per round and the link. `toBeat` is the score they were set, or null when it isn't known.
 */
export function challengeReplyText(
  result: DailyResult,
  gameTitle: string | null,
  toBeat: number | null,
  rank: number,
  entryCount: number,
  challengeId: string,
): string {
  const challenge = `your ${challengeName(gameTitle)}`;
  let headline: string;
  if (toBeat === null) {
    headline = `I took ${challenge}!`;
  } else if (result.score > toBeat) {
    headline = `I beat you! I took ${challenge}.`;
  } else if (result.score === toBeat) {
    headline = isFullMarks(result)
      ? `I matched you with full marks on ${challenge}!`
      : `I matched your score on ${challenge}!`;
  } else {
    headline = `You beat me! I took ${challenge}.`;
  }
  return [
    headline,
    `${scoreLine(result)}, ${ordinal(rank)} of ${entryCount}`,
    emojiRow(result),
    challengeLink(challengeId),
  ].join("\n");
}

/**
 * What a challenger sends to someone new: their place on the leaderboard, and the score to beat. `bestOther` is the best
 * score on the leaderboard but theirs, or null when theirs is the only entry.
 */
export function challengePassOnText(
  result: DailyResult,
  gameTitle: string | null,
  rank: number,
  entryCount: number,
  bestOther: number | null,
  challengeId: string,
): string {
  const challenge = `this ${challengeName(gameTitle)}`;
  const mine = isFullMarks(result) ? "full marks" : scoreLine(result);
  let invitation: string;
  if (bestOther === null || result.score > bestOther) {
    invitation = `I topped the leaderboard on ${challenge} with ${mine}, ${isFullMarks(result) ? "can you match me?" : "can you beat me?"}`;
  } else if (result.score === bestOther) {
    invitation = `I'm joint top of the leaderboard on ${challenge} with ${mine}, ${isFullMarks(result) ? "can you match us?" : "can you beat us?"}`;
  } else {
    const top =
      bestOther === result.maxScore ? "Someone got full marks!" : `The top score is ${bestOther} / ${result.maxScore}.`;
    invitation = `I'm ${ordinal(rank)} of ${entryCount} on ${challenge} with ${mine}, can you beat me? ${top}`;
  }
  return [invitation, emojiRow(result), challengeLink(challengeId)].join("\n");
}

/** "Geoggernaut City Map challenge", or "Geoggernaut challenge" for a Mixed game. */
function challengeName(gameTitle: string | null): string {
  return [SITE_NAME, gameTitle, "challenge"].filter(Boolean).join(" ");
}

function isFullMarks(result: DailyResult): boolean {
  return result.score === result.maxScore;
}

function scoreLine(result: DailyResult): string {
  return `${result.score} / ${result.maxScore}`;
}

function emojiRow(result: DailyResult): string {
  return result.rounds.map((r) => OUTCOME_STYLES[r].emoji).join("");
}

function challengeLink(challengeId: string): string {
  return `${SITE_URL}/challenge?id=${challengeId}`;
}

/** 1st, 2nd, 3rd, 4th ... with 11th, 12th and 13th. */
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}
