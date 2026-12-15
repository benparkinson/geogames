import { useEffect } from "react";
import { useLanguage, type Language } from "../settings/language";
import { de } from "./messages/de";
import { en } from "./messages/en";
import { fr } from "./messages/fr";
import type { Widen } from "./types";

export type Messages = Widen<typeof en>;

/** The text of each language. */
const BY_LANGUAGE: Record<Language, Messages> = { en, de, fr };

export function messagesFor(language: Language): Messages {
  return BY_LANGUAGE[language];
}

/** The messages in the active language. */
export function useMessages(): Messages {
  const [language] = useLanguage();
  return messagesFor(language);
}

/** Keeps the page's `lang` attribute in step with the language. Called once, from `_app`. */
export function useDocumentLanguage(): void {
  const [language] = useLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
}
