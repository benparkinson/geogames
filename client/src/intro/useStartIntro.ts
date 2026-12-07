import { useRouter } from "next/router";
import { creationErrorMessage } from "../api/http";
import { useCreateIntroGame } from "../api/intro";
import { writeIntro } from "./introStorage";

/** Starts an intro game, saves it and opens `/intro`. Call `start` on a click, never on load. */
export function useStartIntro(): { start: () => void; isPending: boolean; errorMessage: string | null } {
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

  const errorMessage = error ? creationErrorMessage(error, "Couldn't start. The server may be down. Try again.") : null;
  return { start, isPending, errorMessage };
}
