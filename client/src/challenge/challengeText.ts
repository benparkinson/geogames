import type { Messages } from "../i18n/useMessages";

/* The words of the friend challenge screens. `gameType` is null for a Mixed game, or one this build doesn't know. */

/** The strip's mono text: "City Map · 3 rounds", or "Mixed · 3 rounds" without a title. */
export function challengeMeta(m: Messages["challenge"], gameTitle: string | null, roundCount: number): string {
  return m.meta(gameTitle ?? m.mixed, roundCount);
}

/** "the same three maps": what the two players share. Tripoints are tripoints, and a Mixed game has rounds. */
export function sameRounds(m: Messages["challenge"], gameType: string | null, roundCount: number): string {
  return m.sameRounds(gameType === "TRIPOINT" ? "tripoint" : gameType === null ? "round" : "map", roundCount);
}
