import { useRouter } from "next/router";
import { creationErrorMessage } from "../api/http";
import { useMessages } from "../i18n/useMessages";
import { useCreateIntroGame } from "../api/intro";
import { writeIntro } from "./introStorage";

/** Starts an intro game, saves it and opens `/intro`. Call `start` on a click, never on load. */
export function useStartIntro(): { start: () => void; isPending: boolean; errorMessage: string | null } {
  const m = useMessages().intro;
  const { mutate, isPending, error } = useCreateIntroGame();
  const router = useRouter();

  function start(): void {
    mutate(undefined, {
      onSuccess: (game) => {
        // Before navigating, so /intro finds the game.
        writeIntro({ v: 1, status: "started", gameId: game.id });
        void router.push("/intro");
      },
    });
  }

  const errorMessage = error ? creationErrorMessage(error, m.startError) : null;
  return { start, isPending, errorMessage };
}
