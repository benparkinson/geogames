import type { Messages } from "./useMessages";

/** A continent named by the server ("North America") in the messages' language, or as it is when unknown. */
export function continentName(name: string, m: Messages): string {
  return (m.continents as Record<string, string | undefined>)[name] ?? name;
}
