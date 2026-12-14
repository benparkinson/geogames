import { useSyncExternalStore } from "react";
import { createListStore } from "../../settings/listStore";

/** How many unfinished games are remembered. */
const MAX_ENTRIES = 5;

/** The server deletes a game 24 hours after it was created; this is a little sooner. */
export const IN_PROGRESS_LIFETIME_MS = 23 * 60 * 60 * 1000;

/** An unfinished game this browser started. It never leaves the browser. */
export interface InProgressGame {
  v: 1;
  gameId: string;
  /** A `GameType` name, or the Mixed option's type. */
  gameType: string;
  /** The 0-based round to resume at. */
  round: number;
  roundCount: number;
  score: number;
  /** Epoch milliseconds. */
  expiresAt: number;
}

const store = createListStore<InProgressGame>(
  "gg-in-progress",
  (e) =>
    e.v === 1 &&
    typeof e.gameId === "string" &&
    typeof e.gameType === "string" &&
    typeof e.round === "number" &&
    typeof e.roundCount === "number" &&
    typeof e.score === "number" &&
    typeof e.expiresAt === "number",
);

/** Saves the newest `MAX_ENTRIES` entries that have not expired. */
function save(entries: InProgressGame[]): void {
  const now = Date.now();
  store.write(entries.filter((e) => e.expiresAt > now).slice(-MAX_ENTRIES));
}

/** Remembers a new game as the newest. Only game creation calls this. */
export function startInProgress(entry: Omit<InProgressGame, "v">): void {
  save([...store.read().filter((e) => e.gameId !== entry.gameId), { v: 1, ...entry }]);
}

/** Updates a remembered game; a game that isn't remembered is left alone, and nothing is written if nothing changed. */
export function updateInProgress(gameId: string, update: { round: number; score: number }): void {
  const entries = store.read();
  const current = entries.find((e) => e.gameId === gameId);
  if (!current || (current.round === update.round && current.score === update.score)) return;
  save(entries.map((e) => (e.gameId === gameId ? { ...e, ...update } : e)));
}

export function removeInProgress(gameId: string): void {
  const entries = store.read();
  if (entries.some((e) => e.gameId === gameId)) save(entries.filter((e) => e.gameId !== gameId));
}

/** The remembered games, newest last. Empty on the server too. Check `expiresAt` against a clock before showing. */
export function useInProgressGames(): InProgressGame[] {
  return useSyncExternalStore(store.subscribe, store.read, () => EMPTY);
}

const EMPTY: InProgressGame[] = [];

/** Test helper: forget the in-memory state so each test starts clean. */
export function resetInProgressStorageForTests(): void {
  store.resetForTests();
}
