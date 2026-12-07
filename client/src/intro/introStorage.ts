import { useSyncExternalStore } from "react";
import { createLocalStore } from "../settings/localStore";

const store = createLocalStore("gg-intro", "gg-intro-change");

/** What this browser did with the intro round. Any entry means the welcome card is not offered again. */
export type IntroEntry = { v: 1; status: "dismissed" } | { v: 1; status: "started"; gameId: string };

/** `useSyncExternalStore` compares snapshots with `Object.is`, so the same string must give the same object. */
let cachedRaw: string | null = null;
let cachedEntry: IntroEntry | null = null;

function parse(raw: string | null): IntroEntry | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const e = value as Record<string, unknown>;
    if (e.v !== 1) return null;
    if (e.status === "dismissed") return { v: 1, status: "dismissed" };
    if (e.status === "started" && typeof e.gameId === "string") return { v: 1, status: "started", gameId: e.gameId };
    return null;
  } catch {
    return null;
  }
}

/** The stored entry, or null if there is none or it can't be understood. */
export function readIntro(): IntroEntry | null {
  const raw = store.read();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedEntry = parse(raw);
  }
  return cachedEntry;
}

export function writeIntro(entry: IntroEntry): void {
  store.write(JSON.stringify(entry));
}

/**
 * The stored entry. Undefined on the server and during the first client render, where storage hasn't been read:
 * unlike null (no entry), it must not be taken for a new player.
 */
export function useIntroEntry(): IntroEntry | null | undefined {
  return useSyncExternalStore<IntroEntry | null | undefined>(store.subscribe, readIntro, () => undefined);
}

/** Test helper: forget the in-memory state so each test starts clean. */
export function resetIntroStorageForTests(): void {
  store.resetForTests();
  cachedRaw = null;
  cachedEntry = null;
}
