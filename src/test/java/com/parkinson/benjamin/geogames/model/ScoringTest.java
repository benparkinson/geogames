package com.parkinson.benjamin.geogames.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ScoringTest {

  /** The same table is in games/common/scoring.test.ts. Keep them identical. */
  @ParameterizedTest
  @CsvSource({
    "CORRECT, 0, 0, 0, 20",
    "CORRECT, 1, 2, 0, 16",
    "CORRECT, 2, 1, 0, 15",
    "CORRECT, 3, 0, 0, 14",
    "CORRECT, 3, 4, 0, 10",
    "OUT_OF_GUESSES, 0, 5, 0, 0",
    "GAVE_UP, 0, 0, 0, 0",
    "UNANSWERED, 0, 0, 0, 0",
    "CORRECT, 0, 4, 3, 19",
    "CORRECT, 9, 9, 0, 0"
  })
  void roundPoints(
      AnswerState state, int hintsUsed, int wrongGuesses, int freeGuesses, int points) {
    assertThat(
            Scoring.roundPoints(
                state, hintsUsed, Scoring.scoredWrongGuesses(wrongGuesses, freeGuesses)))
        .isEqualTo(points);
  }

  @Test
  void easysFreeGuessesAreUsedFirst() {
    assertThat(Scoring.scoredWrongGuesses(2, 3)).isZero();
    assertThat(Scoring.scoredWrongGuesses(3, 3)).isZero();
    assertThat(Scoring.scoredWrongGuesses(5, 3)).isEqualTo(2);
    assertThat(Scoring.scoredWrongGuesses(2, 0)).isEqualTo(2);
  }

  @Test
  void theFreeGuessesComeFromTheDifficulty() {
    assertThat(GameType.freeWrongGuesses(Difficulty.EASY)).isEqualTo(3);
    assertThat(GameType.freeWrongGuesses(Difficulty.NORMAL)).isZero();
    assertThat(GameType.freeWrongGuesses(Difficulty.HARD)).isZero();
  }

  @Test
  void negativeCountsAreRejected() {
    assertThatThrownBy(() -> Scoring.roundPoints(AnswerState.CORRECT, -1, 0))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> Scoring.roundPoints(AnswerState.CORRECT, 0, -1))
        .isInstanceOf(IllegalArgumentException.class);
  }
}
