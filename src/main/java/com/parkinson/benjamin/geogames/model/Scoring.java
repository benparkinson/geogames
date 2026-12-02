package com.parkinson.benjamin.geogames.model;

/**
 * How rounds are scored. The client has the same formula in {@code games/common/scoring.ts}; the
 * two share a test table and must agree.
 */
public final class Scoring {

  public static final int ROUND_START = 20;
  public static final int HINT_COST = 2;
  public static final int WRONG_GUESS_COST = 1;
  public static final int MAX_ROUND_POINTS = ROUND_START;

  private Scoring() {}

  /**
   * The points a round earns, out of {@value #MAX_ROUND_POINTS}. A correct round starts at
   * {@value #ROUND_START} and loses {@value #HINT_COST} per hint used and {@value
   * #WRONG_GUESS_COST} per scored wrong guess, never going below 0. Any other round (given up, out
   * of guesses or unanswered) earns 0, however many of its answers were found.
   *
   * @param scoredWrongGuesses the wrong guesses that cost points: see {@link #scoredWrongGuesses}
   */
  public static int roundPoints(AnswerState answerState, int hintsUsed, int scoredWrongGuesses) {
    if (hintsUsed < 0 || scoredWrongGuesses < 0) {
      throw new IllegalArgumentException(
          "%d hints and %d wrong guesses are not possible"
              .formatted(hintsUsed, scoredWrongGuesses));
    }
    if (answerState != AnswerState.CORRECT) {
      return 0;
    }
    return Math.max(0, ROUND_START - HINT_COST * hintsUsed - WRONG_GUESS_COST * scoredWrongGuesses);
  }

  /**
   * The wrong guesses that cost points: the first {@code freeGuesses} (Easy's extra guesses, see
   * {@link GameType#freeWrongGuesses}) are free.
   */
  public static int scoredWrongGuesses(int wrongGuesses, int freeGuesses) {
    return Math.max(0, wrongGuesses - freeGuesses);
  }
}
