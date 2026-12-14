import { createLocalStore } from "./localStore";

/** A JSON array kept in `localStorage`. Entries that `isEntry` rejects are dropped. */
export function createListStore<T>(key: string, isEntry: (e: Record<string, unknown>) => boolean) {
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
