import { SITE_NAME, SITE_URL } from "../siteName";
import type { Difficulty } from "../api/types";
import { en } from "../i18n/messages/en";
import type { Messages } from "../i18n/useMessages";
import { difficultyLabel } from "../games/common/difficultyLabel";
import { OUTCOME_STYLES } from "../games/common/outcome";
import type { DailyResult } from "./dailyStorage";

/**
 * The spoiler-free text a player copies: the score and one square per round, in order. No answers, game types
 * or hint counts. The link is always /daily, never the game, so nobody can open (and answer) the sharer's game.
 */
export function shareText(
  daily: { date: string; difficulty: Difficulty; result: DailyResult },
  m: Messages = en,
): string {
  const title =
    m.share.dailyTitle(SITE_NAME, daily.date) +
    difficultyLabel(daily.difficulty, m)
      .map((label) => m.share.difficultySuffix(label))
      .join("");
  return [
    title,
    `${daily.result.score} / ${daily.result.maxScore}`,
    daily.result.rounds.map((r) => OUTCOME_STYLES[r].emoji).join(""),
    `${SITE_URL}/daily`,
  ].join("\n");
}
