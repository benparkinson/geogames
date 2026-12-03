import { useSyncExternalStore } from "react";
import { createLocalStore } from "../settings/localStore";

/** How many friends' scores are kept: the games themselves are deleted after a day. */
const MAX_ENTRIES = 20;

/** How many played challenges are remembered. */
const MAX_PLAYED = 50;

/** The score to beat in a game that was started from a friend's challenge. */
export interface ChallengeScore {
  gameId: string;
  /** Null when nobody had finished the challenge yet. */
  score: number | null;
  maxScore: number;
}

/** The player's own score in a challenge they have finished, or made. */
export interface PlayedChallenge {
  challengeId: string;
  score: number;
  maxScore: number;
}

/** A JSON array kept in `localStorage`. Entries that `isEntry` rejects are dropped. */
function createListStore<T>(key: string, isEntry: (e: Record<string, unknown>) => boolean) {
  const store = createLocalStore(key, `${key}-change`);
  let cachedRaw: string | null = null;
  let cachedEntries: T[] = [];

  function parse(raw: string | null): T[] {
    if (raw === null) return [];
    try {
      const value: unknown = JSON.parse(raw);
      if (!Array.isArray(value)) return [];
      return value.filter((e): e is T => typeof e === "object" && e !== null && isEntry(e));
    } catch {
      return [];
    }
  }

  /** `useSyncExternalStore` compares snapshots with `Object.is`, so the same string must give the same array. */
  function read(): T[] {
    const raw = store.read();
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedEntries = parse(raw);
    }
    return cachedEntries;
  }

  return {
    read,
    write: (entries: T[]) => store.write(JSON.stringify(entries)),
    subscribe: store.subscribe,
    resetForTests: () => {
      store.resetForTests();
      cachedRaw = null;
      cachedEntries = [];
    },
  };
}

const hasScores = (e: Record<string, unknown>) => typeof e.score === "number" && typeof e.maxScore === "number";

const toBeat = createListStore<ChallengeScore>(
  "gg-challenges",
  (e) =>
    typeof e.gameId === "string" && (e.score === null || typeof e.score === "number") && typeof e.maxScore === "number",
);

const played = createListStore<PlayedChallenge>(
  "gg-challenges-played",
  (e) => typeof e.challengeId === "string" && hasScores(e),
);

/** Remembers the score to beat in `gameId`, keeping the latest `MAX_ENTRIES` entries. */
export function saveChallengeScore(entry: ChallengeScore): void {
  const others = toBeat.read().filter((e) => e.gameId !== entry.gameId);
  toBeat.write([...others, entry].slice(-MAX_ENTRIES));
}

/** The score to beat in this game, or null if it didn't start from a challenge. Null on the server too. */
export function useChallengeScore(gameId: string): ChallengeScore | null {
  const entries = useSyncExternalStore(toBeat.subscribe, toBeat.read, () => []);
  return entries.find((e) => e.gameId === gameId) ?? null;
}

/** Remembers that a challenge has been played, keeping the latest `MAX_PLAYED` entries. */
export function recordChallengePlayed(entry: PlayedChallenge): void {
  const others = played.read().filter((e) => e.challengeId !== entry.challengeId);
  played.write([...others, entry].slice(-MAX_PLAYED));
}

/** This browser's result in a challenge, or null if it hasn't finished it. Null on the server too. */
export function useChallengePlayed(challengeId: string | null): PlayedChallenge | null {
  return useSyncExternalStore(
    played.subscribe,
    () => played.read().find((e) => e.challengeId === challengeId) ?? null,
    () => null,
  );
}

/** Test helper: forget the in-memory state so each test starts clean. */
export function resetChallengeStorageForTests(): void {
  toBeat.resetForTests();
  played.resetForTests();
}
