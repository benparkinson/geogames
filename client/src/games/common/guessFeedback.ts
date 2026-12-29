import { en } from "../../i18n/messages/en";
import type { Messages } from "../../i18n/useMessages";
import { GuessResult } from "./guessReducer";

/** What to tell the player after a guess, or null for nothing. */
export function feedbackText(result: GuessResult, answerNoun: string, messages: Messages = en): string | null {
  const m = messages.round.feedback;
  switch (result.kind) {
    case "empty":
      return m.empty;
    case "duplicate":
      return m.duplicate(result.guess);
    case "unknown":
      return m.unknown(result.guess, answerNoun);
    case "loading":
      return m.loading;
    case "wrong":
      // The wrong-guess chip shows the guess and its clue.
      return null;
    case "outOfGuesses":
      // The round is over: RoundResult says so, and the feedback line is hidden.
      return null;
    case "correct":
      // The guess shows up in the found answers, so it needs no message.
      return null;
    case "over":
      return null;
  }
}
