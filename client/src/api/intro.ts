import { useMutation } from "@tanstack/react-query";
import { postJson } from "./http";

/** Creates a game of the intro's fixed rounds. It doesn't navigate: the intro page shows the game itself. */
export function useCreateIntroGame() {
  return useMutation({
    mutationFn: () => postJson<{ id: string }>("/api/intro-games", "create intro game", undefined),
  });
}
