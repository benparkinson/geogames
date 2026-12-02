package com.parkinson.benjamin.geogames.service;

import com.parkinson.benjamin.geogames.api.GameResult;
import com.parkinson.benjamin.geogames.dao.GameEntity;
import com.parkinson.benjamin.geogames.dao.GameRoundEntity;
import com.parkinson.benjamin.geogames.dao.RoundGuess;
import com.parkinson.benjamin.geogames.model.AnswerState;
import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameState;
import com.parkinson.benjamin.geogames.model.GameType;
import com.parkinson.benjamin.geogames.model.Scoring;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Works out the points of a round and the overall result of a game from the stored answers. */
final class GameResults {

  private GameResults() {}

  static int pointsFor(GameRoundEntity round, Difficulty difficulty) {
    return Scoring.roundPoints(
        round.getAnswerState(),
        round.getHintsUsed(),
        Scoring.scoredWrongGuesses(
            wrongGuessesFor(round), GameType.freeWrongGuesses(Difficulty.orNormal(difficulty))));
  }

  /**
   * The wrong guesses a round is charged for: the larger of the count the client reported ({@code
   * null}, from an older client, as 0) and the wrong guesses recorded.
   */
  static int wrongGuessesFor(GameRoundEntity round) {
    Integer reported = round.getWrongGuesses();
    long recorded = round.getGuesses().stream().filter(g -> !g.isCorrect()).count();
    return Math.max(reported == null ? 0 : reported, (int) recorded);
  }

  /**
   * A first guess: correct, no hints, no wrong guess reported ({@code null}, from an older client,
   * never counts) and none recorded. {@code hintsUsed} is already the effective count.
   */
  static boolean isFirstGuess(GameRoundEntity round) {
    return round.getAnswerState() == AnswerState.CORRECT
        && round.getHintsUsed() == 0
        && Integer.valueOf(0).equals(round.getWrongGuesses())
        && round.getGuesses().stream().allMatch(RoundGuess::isCorrect);
  }

  static GameResult of(GameEntity game) {
    List<GameRoundEntity> rounds =
        game.getRounds().stream()
            .sorted(Comparator.comparingInt(GameRoundEntity::getRoundNumber))
            .toList();
    List<AnswerState> roundAnswerStates = new ArrayList<>(rounds.size());
    List<Integer> roundPoints = new ArrayList<>(rounds.size());
    List<Integer> roundHintsUsed = new ArrayList<>(rounds.size());
    int roundsUnanswered = 0;
    int roundsCorrect = 0;
    int firstGuessRounds = 0;
    List<Boolean> roundFirstGuess = new ArrayList<>(rounds.size());
    int score = 0;
    for (GameRoundEntity round : rounds) {
      AnswerState state = round.getAnswerState();
      int points = pointsFor(round, game.difficulty());
      roundAnswerStates.add(state);
      roundPoints.add(points);
      roundHintsUsed.add(round.getHintsUsed());
      score += points;
      boolean firstGuess = isFirstGuess(round);
      roundFirstGuess.add(firstGuess);
      if (firstGuess) {
        firstGuessRounds++;
      }
      if (state == AnswerState.UNANSWERED) {
        roundsUnanswered++;
      } else if (state == AnswerState.CORRECT) {
        roundsCorrect++;
      }
    }
    GameState gameState;
    if (roundsUnanswered == 0) {
      gameState = GameState.FINISHED;
    } else if (roundsUnanswered == rounds.size()) {
      gameState = GameState.CREATED;
    } else {
      gameState = GameState.IN_PROGRESS;
    }
    return new GameResult(
        gameState,
        roundsUnanswered,
        score,
        roundAnswerStates,
        Scoring.MAX_ROUND_POINTS * rounds.size(),
        roundsCorrect,
        roundPoints,
        roundHintsUsed,
        roundFirstGuess,
        firstGuessRounds);
  }
}
