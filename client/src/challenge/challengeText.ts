import type { Difficulty } from "../api/types";

/* The words of the friend challenge screens. `gameType` is null for a Mixed game, or one this build doesn't know. */

const NUMBERS: Record<number, string> = { 2: "two", 3: "three", 5: "five", 10: "ten" };

const DIFFICULTY_NAMES: Record<Difficulty, string> = { EASY: "Easy", NORMAL: "Normal", HARD: "Hard" };

/** The strip's mono text: "City Map · 3 rounds", or "Mixed · 3 rounds" without a title. */
export function challengeMeta(gameTitle: string | null, roundCount: number): string {
  return `${gameTitle ?? "Mixed"} · ${roundCount} ${roundCount === 1 ? "round" : "rounds"}`;
}

/** "the same three maps": what the two players share. Tripoints are tripoints, and a Mixed game has rounds. */
export function sameRounds(gameType: string | null, roundCount: number): string {
  const noun = gameType === "TRIPOINT" ? "tripoint" : gameType === null ? "round" : "map";
  return roundCount === 1 ? `the same ${noun}` : `the same ${NUMBERS[roundCount] ?? roundCount} ${noun}s`;
}

export function difficultyName(difficulty: Difficulty): string {
  return DIFFICULTY_NAMES[difficulty];
}
