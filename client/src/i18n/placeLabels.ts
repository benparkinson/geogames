import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useQueries } from "@tanstack/react-query";
import { placeNamesQuery, type PlaceKind, type PlaceName, type PlaceTranslations } from "../api/placeNames";
import { currentLanguage, useLanguage, type Language } from "../settings/language";

/** What the active language calls each place: canonical English name to its names, display name first. */
type Table = ReadonlyMap<string, readonly string[]>;

const NONE: Table = new Map();
let table: Table = NONE;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Replaces the table and re-renders what shows a place name. */
export function setPlaceTranslations(next: Table): void {
  table = next;
  listeners.forEach((listener) => listener());
}

/** The table of a language from the places' lists. The first list to name a place wins a clash (countries first). */
export function buildPlaceTable(lists: readonly (readonly PlaceName[] | undefined)[], language: Language): Table {
  const built = new Map<string, readonly string[]>();
  if (language === "en") return built;
  for (const list of lists) {
    for (const place of list ?? []) {
      const names = place.translations?.[language];
      if (names && names.length > 0 && !built.has(place.name)) built.set(place.name, names);
    }
  }
  return built;
}

/** The name of a place (given by its canonical English name) in the active language, English when it has none. */
export function placeLabel(name: string): string {
  return table.get(name)?.[0] ?? name;
}

/** Every name the active language has for a place, display name first; none for English. */
export function placeTranslations(name: string): readonly string[] {
  return table.get(name) ?? [];
}

/**
 * A name in the active language: from the round's own translations (a river or lake the name lists don't have), else
 * from the lists, else as it is.
 */
export function translatedName(name: string, translations?: Record<string, PlaceTranslations>): string {
  const language = currentLanguage();
  return language === "en" ? name : (translations?.[name]?.[language]?.[0] ?? placeLabel(name));
}

/** `placeLabel`, re-rendering the component when the translations arrive or the language changes. */
export function usePlaceLabel(): (name: string) => string {
  useSyncExternalStore(
    subscribe,
    () => table,
    () => NONE,
  );
  return placeLabel;
}

/** The answers with the active language's names added as aliases, so a guess in that language matches. */
export function useTranslatedAnswers<T extends { name: string; additionalNames: string[] }>(answers: T[]): T[] {
  const current = useSyncExternalStore(
    subscribe,
    () => table,
    () => NONE,
  );
  return useMemo(
    () =>
      current.size === 0
        ? answers
        : answers.map((answer) => {
            const names = current.get(answer.name);
            return names ? { ...answer, additionalNames: [...answer.additionalNames, ...names] } : answer;
          }),
    [answers, current],
  );
}

const KINDS: readonly PlaceKind[] = ["countries", "rivers", "lakes"];

/**
 * Fetches the three name lists when the language isn't English (they are cached for the autocomplete anyway) and
 * keeps the table in step. Called once, from `_app`.
 */
export function usePlaceTranslationLoader(): void {
  const [language] = useLanguage();
  const lists = useQueries({
    queries: KINDS.map((kind) => ({ ...placeNamesQuery<PlaceName>(kind), enabled: language !== "en" })),
  });
  const [countries, rivers, lakes] = lists.map((list) => list.data);
  useEffect(() => {
    setPlaceTranslations(buildPlaceTable([countries, rivers, lakes], language));
  }, [countries, rivers, lakes, language]);
}

/** Test helper: forget the translations. */
export function resetPlaceTranslationsForTests(): void {
  setPlaceTranslations(NONE);
}
