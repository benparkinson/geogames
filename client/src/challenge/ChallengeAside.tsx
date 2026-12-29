import { useMessages } from "../i18n/useMessages";
import { normalDescription } from "../components/DifficultyToggle";
import HowItWorks from "../components/HowItWorks";
import { LANDING, type LandingType } from "../games/landing";
import { gameDescription, gameName } from "../games/names";
import { MENU_OPTIONS } from "../games/registry";

/** Beside a challenge's card on a wide screen: what its game is and how a round scores. */
export default function ChallengeAside({ gameType }: { gameType: string | null }): React.JSX.Element {
  const messages = useMessages();
  // Mixed has no landing page, and neither has a game newer than this build.
  const type = gameType !== null && gameType in LANDING ? (gameType as LandingType) : null;
  const option = MENU_OPTIONS.find((candidate) => candidate.type === type);
  return (
    <HowItWorks
      heading={
        option ? messages.challenge.howWorks(gameName(messages, option.type)) : messages.challenge.howScoringWorks
      }
    >
      {option && (
        <>
          <p>{gameDescription(messages, option.type)}</p>
          <p>{normalDescription(messages, option.hasClues ?? false)}</p>
        </>
      )}
    </HowItWorks>
  );
}
