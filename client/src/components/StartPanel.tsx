import { useState } from "react";
import Link from "next/link";
import { useCreateGame } from "../api/games";
import { creationErrorMessage } from "../api/http";
import { LANDING, landingPath, type LandingType } from "../games/landing";
import { useDifficulty } from "../settings/difficulty";
import { MenuOption, ROUND_OPTIONS } from "../games/registry";
import { Button, Checkbox, Notice, Spinner, ToggleGroup } from "../ui";
import { useDelayedFlag } from "../ui/useDelayedFlag";
import DifficultyToggle from "./DifficultyToggle";

/**
 * The chosen game with its round count, Difficulty control, "Challenge a friend" box and start button. It creates the
 * game; with the box ticked the game opens on the invite card. `howToPlayLink`
 * links to the game's landing page (Mixed has none); the landing page itself turns it off.
 */
export default function StartPanel({
  option,
  howToPlayLink = true,
}: {
  option: MenuOption;
  howToPlayLink?: boolean;
}): React.JSX.Element {
  const { createGame, isLoading, error } = useCreateGame();
  const [difficulty] = useDifficulty();
  const [rounds, setRounds] = useState(5);
  // Never remembered: a challenge is asked for each time.
  const [invite, setInvite] = useState(false);
  const slow = useDelayedFlag(isLoading, 3000);

  return (
    <aside className="home-start" aria-label="Start a game">
      <div className="home-start__row">
        <div className="home-start__title">
          <option.Icon size={20} aria-hidden="true" />
          <span>{option.title}</span>
          {howToPlayLink && option.type in LANDING && (
            <Link className="home-start__help" href={landingPath(option.type as LandingType)}>
              How to play
            </Link>
          )}
        </div>
        <div className="home-start__rounds">
          <span id="rounds-label" className="gg-label">
            Rounds
          </span>
          <ToggleGroup
            size="sm"
            name="rounds"
            value={rounds}
            onChange={setRounds}
            aria-labelledby="rounds-label"
            options={ROUND_OPTIONS.map((n) => ({ value: n, label: n }))}
          />
        </div>
        <div className="home-start__difficulty">
          <DifficultyToggle hasClues={option.hasClues ?? false} easyDescription={option.easyDescription} />
        </div>
        <div className="home-start__invite">
          <Checkbox label="Challenge a friend" checked={invite} onChange={setInvite} />
          {invite && (
            <span className="gg-difficulty__description gg-text-muted">
              A shareable link will be created before the game
            </span>
          )}
        </div>
        <Button
          variant="primary"
          className="home-start-button"
          // Hard only means something for a game with clues, so any other game starts as Normal.
          onClick={() =>
            createGame(option.type, rounds, difficulty === "HARD" && !option.hasClues ? "NORMAL" : difficulty, invite)
          }
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Spinner size="sm" decorative /> Starting…
            </>
          ) : (
            "Start game"
          )}
        </Button>
      </div>
      <div aria-live="polite" className="home-start__status">
        {isLoading && slow && (
          <p className="gg-text-muted">Waking up the server. The first game can take up to a minute.</p>
        )}
        {!!error && !isLoading && <Notice>{creationErrorMessage(error)}</Notice>}
      </div>
    </aside>
  );
}
