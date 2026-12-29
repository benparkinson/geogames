import { useId } from "react";
import { ToggleGroup } from "../ui";
import type { Difficulty } from "../api/types";
import { useMessages, type Messages } from "../i18n/useMessages";
import { useDifficulty } from "../settings/difficulty";

function descriptions(m: Messages["difficulty"], hasClues: boolean): Record<Difficulty, string> {
  // Without distance clues `StartPanel` starts Hard as Normal.
  return hasClues
    ? { EASY: m.easyDescription, NORMAL: m.normalDescription, HARD: m.hardDescription }
    : { EASY: m.easyDescription, NORMAL: m.noCluesNormalDescription, HARD: m.noCluesHardDescription };
}

/** What Normal does in a game with or without distance clues. */
export function normalDescription(m: Messages, hasClues: boolean): string {
  return descriptions(m.difficulty, hasClues).NORMAL;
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
  const m = useMessages().difficulty;
  const [difficulty, setDifficulty] = useDifficulty();
  const id = useId();
  const labelId = `${id}-label`;
  const description =
    difficulty === "EASY" && easyDescription ? easyDescription : descriptions(m, hasClues)[difficulty];

  return (
    <div className="gg-difficulty" title={description}>
      <span id={labelId} className="gg-label">
        {m.label}
      </span>
      <ToggleGroup
        size="sm"
        name={`difficulty-${id}`}
        aria-labelledby={labelId}
        value={difficulty}
        onChange={setDifficulty}
        options={[
          { value: "EASY", label: m.easy },
          { value: "NORMAL", label: m.normal },
          { value: "HARD", label: m.hard },
        ]}
      />
      <span className="gg-difficulty__description gg-text-muted">{description}</span>
    </div>
  );
}
