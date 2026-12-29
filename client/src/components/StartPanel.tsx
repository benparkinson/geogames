import { useState } from "react";
import Link from "next/link";
import { useMessages } from "../i18n/useMessages";
import { useCreateGame } from "../api/games";
import { creationErrorMessage } from "../api/http";
import { gameEasyDescription, gameName } from "../games/names";
import { LANDING, landingPath, type LandingType } from "../games/landing";
import { useDifficulty } from "../settings/difficulty";
import { MenuOption, ROUND_OPTIONS } from "../games/registry";
import { Button, Checkbox, Notice, Spinner, ToggleGroup } from "../ui";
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
  const messages = useMessages();
  const m = messages.start;
  const { createGame, isLoading, error } = useCreateGame();
  const [difficulty] = useDifficulty();
  const [rounds, setRounds] = useState(5);
  // Never remembered: a challenge is asked for each time.
  const [invite, setInvite] = useState(false);

  return (
    <aside className="home-start" aria-label={m.aria}>
      <div className="home-start__row">
        <div className="home-start__title">
          <option.Icon size={20} aria-hidden="true" />
          <span>{gameName(messages, option.type)}</span>
          {howToPlayLink && option.type in LANDING && (
            <Link className="home-start__help" href={landingPath(option.type as LandingType)}>
              {m.howToPlay}
            </Link>
          )}
        </div>
        <div className="home-start__rounds">
          <span id="rounds-label" className="gg-label">
            {m.rounds}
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
          <DifficultyToggle
            hasClues={option.hasClues ?? false}
            easyDescription={gameEasyDescription(messages, option.type)}
          />
        </div>
        <div className="home-start__invite">
          <Checkbox label={m.challenge} checked={invite} onChange={setInvite} />
          {invite && <span className="gg-difficulty__description gg-text-muted">{m.linkNote}</span>}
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
              <Spinner size="sm" decorative /> {m.starting}
            </>
          ) : (
            m.start
          )}
        </Button>
      </div>
      <div aria-live="polite" className="home-start__status">
        {!!error && !isLoading && <Notice>{creationErrorMessage(error)}</Notice>}
      </div>
    </aside>
  );
}
