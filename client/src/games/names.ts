import { en } from "../i18n/messages/en";
import type { Messages } from "../i18n/useMessages";

/**
 * The English name of every game, keyed by the backend GameType name (they come from the messages, where each
 * language has its own). This is the name behind the landing page slugs and the test; what a player sees comes from
 * `useMessages().games.names`.
 */
export const GAME_NAMES = en.games.names;

/** A backend GameType name, or the request-only RANDOM. */
export type GameTypeName = keyof typeof GAME_NAMES;

/** A game's name in the language of `m`; an unknown type (a game newer than this build) names itself. */
export function gameName(m: Messages, type: string): string {
  const names: Record<string, string> = m.games.names;
  return names[type] ?? type;
}

/** A game's home page card text in the language of `m`. */
export function gameDescription(m: Messages, type: string): string {
  const descriptions: Record<string, string> = m.games.descriptions;
  return descriptions[type] ?? "";
}

/** What Easy does in a game whose Easy differs from the usual text, in the language of `m`; else undefined. */
export function gameEasyDescription(m: Messages, type: string): string | undefined {
  const descriptions: Record<string, string | undefined> = m.games.easyDescriptions;
  return descriptions[type];
}
