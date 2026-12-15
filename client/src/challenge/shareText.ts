import { SITE_NAME, SITE_URL } from "../siteName";
import { en } from "../i18n/messages/en";
import type { Messages } from "../i18n/useMessages";
import { OUTCOME_STYLES } from "../games/common/outcome";
import type { DailyResult } from "../daily/dailyStorage";
import type { Difficulty } from "../api/types";
import { difficultyLabel } from "../games/common/difficultyLabel";

/*
 * The spoiler-free texts a player copies about a challenge: never an answer, and the link is always the challenge's,
 * never a game's. In all of them `gameTitle` names the type of the challenge's rounds, and is null for a Mixed game,
 * which names none. Full marks can't be beaten, only matched, so a text inviting someone to beat full marks asks them
 * to match it instead. The words are `share` in the messages; each function takes the messages of the language to
 * write in.
 */

/** The invitation sent before playing, so with no score: what the challenge is and the link. */
export function challengeInviteText(
  gameTitle: string | null,
  roundCount: number,
  difficulty: Difficulty,
  challengeId: string,
  m: Messages = en,
): string {
  return [challengeInviteLine(gameTitle, roundCount, difficulty, m), challengeLink(challengeId)].join("\n");
}

/** The first line of `challengeInviteText`. Normal goes unsaid. */
export function challengeInviteLine(
  gameTitle: string | null,
  roundCount: number,
  difficulty: Difficulty,
  m: Messages = en,
): string {
  const on = difficultyLabel(difficulty, m)
    .map((label) => m.share.on(label))
    .join("");
  return m.share.invite(challengeName(gameTitle, m), m.share.rounds(roundCount), on);
}

/** The invitation from whoever made the challenge: their score, one emoji per round and the link. */
export function challengeShareText(
  result: DailyResult,
  gameTitle: string | null,
  challengeId: string,
  m: Messages = en,
): string {
  const game = m.share.aGame(gameTitle);
  const invitation = isFullMarks(result) ? m.share.sharedFull(game, SITE_NAME) : m.share.sharedPlayed(game, SITE_NAME);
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
  m: Messages = en,
): string {
  const name = challengeName(gameTitle, m);
  let headline: string;
  if (toBeat === null) {
    headline = m.share.replyTook(name);
  } else if (result.score > toBeat) {
    headline = m.share.replyBeat(name);
  } else if (result.score === toBeat) {
    headline = isFullMarks(result) ? m.share.replyMatchedFull(name) : m.share.replyMatched(name);
  } else {
    headline = m.share.replyLost(name);
  }
  return [
    headline,
    m.share.place(scoreLine(result), rank, entryCount),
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
  m: Messages = en,
): string {
  const name = challengeName(gameTitle, m);
  const full = isFullMarks(result);
  const mine = full ? m.share.fullMarks : scoreLine(result);
  let invitation: string;
  if (bestOther === null || result.score > bestOther) {
    invitation = m.share.passOnTop(name, mine, full);
  } else if (result.score === bestOther) {
    invitation = m.share.passOnJoint(name, mine, full);
  } else {
    const top = bestOther === result.maxScore ? m.share.someoneFull : m.share.topScore(bestOther, result.maxScore);
    invitation = m.share.passOnPlace(rank, entryCount, name, mine, top);
  }
  return [invitation, emojiRow(result), challengeLink(challengeId)].join("\n");
}

/** "Geoggernaut City Map challenge", or "Geoggernaut challenge" for a Mixed game. */
function challengeName(gameTitle: string | null, m: Messages): string {
  return m.share.challengeName(SITE_NAME, gameTitle);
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
export function ordinal(n: number, m: Messages = en): string {
  return m.common.ordinal(n);
}
