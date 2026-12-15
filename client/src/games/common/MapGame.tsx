import { MapProps } from "../../map/MapProps";
import { usePlaceLabel, useTranslatedAnswers } from "../../i18n/placeLabels";
import { useMessages } from "../../i18n/useMessages";
import { AnswerCandidate } from "./answers";
import GameLayout from "./GameLayout";
import GameTopBar from "./GameTopBar";
import { foundAnswers, type GuessClue } from "./guessReducer";
import type { HintConfig } from "./hints";
import { Round, RoundAnswer } from "./Model";
import RoundPanel from "./RoundPanel";
import { liveProgress, roundView } from "./roundView";
import type { Suggestion } from "./suggestions";
import { useRoundGuesses } from "./useRoundGuesses";

function MapGame<Type>({
  data,
  answerCount,
  MapComponent,
  answers,
  round,
  prompt,
  inputPlaceholder,
  answerNoun,
  blankMap,
  suggestions,
  isKnownGuess,
  namesLoading,
  hints,
  clueFor,
  submitAnswer,
}: MapGameProps<Type>): React.JSX.Element {
  usePlaceLabel();
  const matchable = useTranslatedAnswers(answers);
  const { state, submitGuess, giveUp, takeHint } = useRoundGuesses({
    round,
    answers: matchable,
    answerCount,
    isKnownGuess,
    namesLoading,
    clueFor,
    submitAnswer,
  });
  const { gaveUp, over: gameOver, hintsUsed } = state;
  const view = roundView(round, state, answerCount, hints, useMessages());

  const map = (
    <MapComponent
      data={data}
      gameOver={gameOver}
      gaveUp={gaveUp}
      hintsUsed={hintsUsed}
      foundAtHint={state.foundAtHint}
      found={foundAnswers(state)}
    />
  );

  const panel = (
    <RoundPanel
      round={round}
      state={state}
      view={view}
      prompt={prompt}
      inputPlaceholder={inputPlaceholder}
      answerNoun={answerNoun}
      suggestions={suggestions}
      allAnswers={answers.map((a) => a.name)}
      hints={hints}
      submitGuess={submitGuess}
      giveUp={giveUp}
      takeHint={takeHint}
    />
  );

  return (
    <GameLayout
      topBar={<GameTopBar round={round} progress={liveProgress(round, view)} />}
      map={map}
      panel={panel}
      mapClassName={blankMap && !gameOver ? "game-map--blank" : undefined}
      over={gameOver}
    />
  );
}

export interface MapGameProps<Type> {
  data: Type;
  answerCount: number;
  MapComponent: React.ComponentType<MapProps<Type>>;
  /** The answers to find, with the aliases that also count. */
  answers: AnswerCandidate[];
  round: Round;
  prompt: string;
  inputPlaceholder: string;
  /** What the player is naming, singular: used in "We don't recognise "x" as a country". */
  answerNoun: string;
  /** Shows a grey map instead of the real one while the round is being played. */
  blankMap?: boolean;
  suggestions?: Suggestion[];
  isKnownGuess?: (guess: string) => boolean;
  /** The name list is still loading, so guesses are held back. */
  namesLoading?: boolean;
  /** What the round's hints say. The round's `hintCount` (from the backend) says how many there are. */
  hints: HintConfig;
  /**
   * Gives a wrong guess a clue (distance and direction to the nearest answer not found yet). Leave it
   * out for a game whose map already shows where the answer is. Hard mode hides the clues.
   */
  clueFor?: (guess: string, targets: string[]) => GuessClue | null;
  submitAnswer: (answer: RoundAnswer) => void;
}

export default MapGame;
