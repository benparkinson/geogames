import { useSyncExternalStore } from "react";
import { createLocalStore } from "./localStore";

export const LANGUAGES = ["en", "de", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];

/** The languages the site has text for. */
let available: readonly Language[] = LANGUAGES;

const store = createLocalStore("gg-language", "gg-language-change");

function isLanguage(value: string | null): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/** The first of the browser's languages (`de-AT`, `fr`, ...) that is one of ours, else English. */
export function detectLanguage(
  browserLanguages: readonly string[],
  available: readonly Language[] = LANGUAGES,
): Language {
  for (const tag of browserLanguages) {
    const prefix = tag.toLowerCase().split("-")[0];
    const match = available.find((language) => language === prefix);
    if (match) return match;
  }
  return "en";
}

function read(): Language {
  const stored = store.read();
  if (isLanguage(stored) && available.includes(stored)) return stored;
  const browser = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  return detectLanguage(browser.filter(Boolean), available);
}

function write(language: Language): void {
  store.write(language);
}

/** The active language, for code that is not a component. */
export function currentLanguage(): Language {
  return read();
}

/** The Language setting: the stored choice, else the browser's language, else English. English on the server. */
export function useLanguage(): [Language, (language: Language) => void] {
  const language = useSyncExternalStore(store.subscribe, read, () => "en" as const);
  return [language, write];
}

/** Test helper: pretend more languages have text. */
export function setAvailableLanguagesForTests(languages: readonly Language[]): void {
  available = languages;
}

/** Test helper: forget the in-memory state so each test starts clean. */
export function resetLanguageForTests(): void {
  available = LANGUAGES;
  store.resetForTests();
}
