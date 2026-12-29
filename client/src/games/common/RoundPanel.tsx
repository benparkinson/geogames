import { useState } from "react";
import GuessForm from "./GuessForm";
import GuessList from "./GuessList";
import { GuessResult, GuessState, foundAnswers, wrongGuesses } from "./guessReducer";
import type { HintConfig } from "./hints";
import type { Round } from "./Model";
import RoundActions from "./RoundActions";
import RoundBrief from "./RoundBrief";
import RoundResult from "./RoundResult";
import RoundTokens from "./RoundTokens";
import type { RoundView } from "./roundView";
import { freeGuesses } from "./scoring";
import type { Suggestion } from "./suggestions";
import { ContinentIcon, HintIcon } from "../../ui/icons";
import IntroTip from "../../intro/IntroTip";
import { useMessages } from "../../i18n/useMessages";

export interface RoundPanelProps {
  round: Round;
  state: GuessState;
  view: RoundView;
  prompt: string;
  inputPlaceholder: string;
  answerNoun: string;
  suggestions?: Suggestion[];
  /** Every answer's name, shown in the slots when the round is revealed. */
  allAnswers: string[];
  hints: HintConfig;
  submitGuess: (guess: string) => GuessResult;
  giveUp: () => void;
  takeHint: () => void;
}

/** The panel beside the map: the brief, hints, the guess list, and either the guess form or the result. */
export default function RoundPanel({
  round,
  state,
  view,
  prompt,
  inputPlaceholder,
  answerNoun,
  suggestions,
  allAnswers,
  hints,
  submitGuess,
  giveUp,
  takeHint,
}: RoundPanelProps): React.JSX.Element {
  const m = useMessages();
  const guessList = (
    <GuessList
      state={state}
      answerCount={view.answerCount}
      allAnswers={allAnswers}
      showClues={round.difficulty !== "HARD"}
      freeGuesses={freeGuesses(round.difficulty)}
    />
  );
  const gameOver = state.over;
  // A round that was already over when the panel appeared (one revisited through the dots) shows its score at once.
  const [startedOver] = useState(state.over);
  return (
    <>
      <RoundBrief question={prompt} found={foundAnswers(state).length} answerCount={view.answerCount} />
      {(view.continentText !== null || view.hintTexts.length > 0) && (
        <ul className="round-hints" aria-label={m.round.hints}>
          {view.continentText !== null && (
            <li>
              <ContinentIcon aria-hidden="true" /> {view.continentText}
            </li>
          )}
          {view.hintTexts.map((text, index) => (
            <li key={index}>
              <HintIcon aria-hidden="true" /> {text}
            </li>
          ))}
        </ul>
      )}
      {round.intro && !gameOver && <IntroTip round={round.currentRound} />}
      <div className="round-panel__body">
        {gameOver ? (
          <>
            <RoundResult
              view={view}
              round={round}
              animate={!startedOver}
              answers={allAnswers}
              wrongGuesses={wrongGuesses(state).map((guess) => guess.text)}
            />
          </>
        ) : (
          <>
            {guessList}
            <RoundTokens
              hintCount={round.hintCount}
              hintsUsed={view.hintsUsed}
              guessLimit={round.guessLimit}
              wrongGuesses={view.wrongGuesses}
              difficulty={round.difficulty}
            />
            <GuessForm
              submitGuess={submitGuess}
              inputPlaceholder={inputPlaceholder}
              answerNoun={answerNoun}
              suggestions={suggestions}
            />
            <RoundActions
              hints={hints}
              hintCount={round.hintCount}
              hintsUsed={view.hintsUsed}
              onHint={takeHint}
              onGiveUp={giveUp}
            />
          </>
        )}
      </div>
    </>
  );
}
