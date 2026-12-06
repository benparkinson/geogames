import { useId } from "react";
import { ToggleGroup } from "../ui";
import type { Difficulty } from "../api/types";
import { useDifficulty } from "../settings/difficulty";

const DESCRIPTIONS: Record<Difficulty, string> = {
  EASY: "The continent is shown and 3 wrong guesses cost nothing.",
  NORMAL: "A distance and direction clue after each wrong guess.",
  HARD: "No distance or direction clues after a wrong guess.",
};

/** For a game that gives no distance clues, where `StartPanel` starts Hard as Normal. */
const NO_CLUES_DESCRIPTIONS: Record<Difficulty, string> = {
  EASY: DESCRIPTIONS.EASY,
  NORMAL: "Each wrong guess costs a point.",
  HARD: "This game gives no clues, so Hard plays as Normal.",
};

/** What Normal does in a game with or without distance clues. */
export function normalDescription(hasClues: boolean): string {
  return (hasClues ? DESCRIPTIONS : NO_CLUES_DESCRIPTIONS).NORMAL;
}

/** The Difficulty control, on the start screens only: a game keeps the difficulty it started with. */
export default function DifficultyToggle({
  hasClues = true,
  easyDescription,
}: {
  hasClues?: boolean;
  /** The game's own Easy text. */
  easyDescription?: string;
}): React.JSX.Element {
  const [difficulty, setDifficulty] = useDifficulty();
  const id = useId();
  const labelId = `${id}-label`;
  const description =
    difficulty === "EASY" && easyDescription
      ? easyDescription
      : (hasClues ? DESCRIPTIONS : NO_CLUES_DESCRIPTIONS)[difficulty];

  return (
    <div className="gg-difficulty" title={description}>
      <span id={labelId} className="gg-label">
        Difficulty
      </span>
      <ToggleGroup
        size="sm"
        name={`difficulty-${id}`}
        aria-labelledby={labelId}
        value={difficulty}
        onChange={setDifficulty}
        options={[
          { value: "EASY", label: "Easy" },
          { value: "NORMAL", label: "Normal" },
          { value: "HARD", label: "Hard" },
        ]}
      />
      <span className="gg-difficulty__description gg-text-muted">{description}</span>
    </div>
  );
}
