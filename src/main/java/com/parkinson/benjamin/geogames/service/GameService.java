package com.parkinson.benjamin.geogames.service;

import com.parkinson.benjamin.geogames.api.BadRequestException;
import com.parkinson.benjamin.geogames.api.GameCreationResponse;
import com.parkinson.benjamin.geogames.api.GameResult;
import com.parkinson.benjamin.geogames.api.GameRound;
import com.parkinson.benjamin.geogames.api.GameTypeResponse;
import com.parkinson.benjamin.geogames.api.RecordedGuess;
import com.parkinson.benjamin.geogames.api.RoundAnswerResponse;
import com.parkinson.benjamin.geogames.api.RoundGuessesResponse;
import com.parkinson.benjamin.geogames.api.RoundHintsResponse;
import com.parkinson.benjamin.geogames.dao.GameEntity;
import com.parkinson.benjamin.geogames.dao.GameRepository;
import com.parkinson.benjamin.geogames.dao.GameRoundEntity;
import com.parkinson.benjamin.geogames.model.AnswerState;
import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameData;
import com.parkinson.benjamin.geogames.model.GameOrigin;
import com.parkinson.benjamin.geogames.model.GameState;
import com.parkinson.benjamin.geogames.model.GameType;
import com.parkinson.benjamin.geogames.service.challenge.ChallengeEntryStore;
import com.parkinson.benjamin.geogames.service.challenge.ChallengeService;
import com.parkinson.benjamin.geogames.service.daily.DailyScoreStore;
import com.parkinson.benjamin.geogames.service.daily.PinnedRound;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics;
import com.parkinson.benjamin.geogames.service.stats.GameFinished;
import com.parkinson.benjamin.geogames.service.stats.GameStarted;
import com.parkinson.benjamin.geogames.service.stats.RoundAnswered;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.UUID;
import java.util.function.BiFunction;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
public class GameService {

  private static final int MAX_ROUNDS = 10;

  private final GameRepository gameRepository;
  private final RoundGenerators generators;
  private final ObjectMapper objectMapper;
  private final Random random;
  private final ApplicationEventPublisher events;
  private final RoundRules rules;
  private final KnownPlaceNames placeNames;
  private final DailyScoreStore dailyScores;
  private final ChallengeEntryStore challengeEntries;
  private final RoundContinents roundContinents;
  private final GameMetrics metrics;
  private final Clock clock;

  public GameService(
      GameRepository gameRepository,
      RoundGenerators generators,
      RoundRules rules,
      ObjectMapper objectMapper,
      Random random,
      ApplicationEventPublisher events,
      KnownPlaceNames placeNames,
      DailyScoreStore dailyScores,
      ChallengeEntryStore challengeEntries,
      RoundContinents roundContinents,
      GameMetrics metrics,
      Clock clock) {
    this.gameRepository = gameRepository;
    this.generators = generators;
    this.objectMapper = objectMapper;
    this.random = random;
    this.events = events;
    this.rules = rules;
    this.placeNames = placeNames;
    this.dailyScores = dailyScores;
    this.challengeEntries = challengeEntries;
    this.roundContinents = roundContinents;
    this.metrics = metrics;
    this.clock = clock;
  }

  @Transactional
  public GameCreationResponse createGame(
      String gameType, List<String> mixedTypes, int numberOfRounds, Difficulty difficulty) {
    if (numberOfRounds < 1 || numberOfRounds > MAX_ROUNDS) {
      throw new BadRequestException(
          "Number of rounds must be between 1 and %d, was %d!"
              .formatted(MAX_ROUNDS, numberOfRounds));
    }

    GameSelection selection = GameSelection.parse(gameType);
    List<GameData> gameData =
        selection.isRandom()
            ? generators.generateMixed(numberOfRounds, typesToMix(mixedTypes), random)
            : generators.generate(selection.type(), numberOfRounds, Set.of(), random);

    return createGame(
        gameData.stream().map(PinnedRound::of).toList(),
        selection.isRandom() ? "RANDOM" : selection.type().name(),
        difficulty,
        null);
  }

  /**
   * The types a mixed game picks from: those named, or every type when {@code names} is null. Names
   * this server doesn't know are ignored, so that a frontend ahead of it still works.
   *
   * @throws BadRequestException if none of the names is a game type
   */
  private static List<GameType> typesToMix(List<String> names) {
    List<GameType> types =
        Arrays.stream(GameType.values())
            .filter(type -> names == null || names.contains(type.name()))
            .toList();
    if (types.isEmpty()) {
      throw new BadRequestException("None of the game types to mix is known!");
    }
    return types;
  }

  /** Makes a game from rounds that were chosen earlier (the daily's or the intro's). */
  @Transactional
  public GameCreationResponse createGame(
      List<PinnedRound> rounds, String gameMode, Difficulty difficulty, LocalDate dailyDate) {
    return createGame(rounds, gameMode, difficulty, dailyDate, null, null);
  }

  /** The same, with the score to beat and the challenge for a game started from one. */
  @Transactional
  public GameCreationResponse createGame(
      List<PinnedRound> rounds,
      String gameMode,
      Difficulty difficulty,
      LocalDate dailyDate,
      Integer challengeScore,
      Long challengeId) {
    List<GameRoundEntity> entities = new ArrayList<>(rounds.size());
    for (int i = 0; i < rounds.size(); i++) {
      entities.add(new GameRoundEntity(i, rounds.get(i).gameType(), rounds.get(i).roundKey()));
    }
    GameEntity game =
        new GameEntity(entities, gameMode, difficulty, dailyDate, challengeScore, challengeId);
    GameCreationResponse response =
        new GameCreationResponse(gameRepository.save(game).getPublicId());
    metrics.gameStarted(gameMode, difficulty, game.origin());
    events.publishEvent(new GameStarted(LocalDate.now(clock), game.origin(), difficulty));
    return response;
  }

  /**
   * What a challenge copies from a game, or empty if there is no such game.
   * An unfinished game has no score yet.
   *
   * @throws BadRequestException for a daily or intro game
   */
  @Transactional(readOnly = true)
  public Optional<ChallengeSource> challengeSource(UUID gameId) {
    return gameRepository
        .findByPublicId(gameId)
        .map(
            game -> {
              if (game.getDailyDate() != null) {
                throw new BadRequestException("A daily game has its own share");
              }
              if (game.origin() == GameOrigin.INTRO) {
                throw new BadRequestException("An intro game can't be a challenge");
              }
              GameResult result = GameResults.of(game);
              List<PinnedRound> rounds =
                  game.getRounds().stream()
                      .sorted(Comparator.comparingInt(GameRoundEntity::getRoundNumber))
                      .map(r -> new PinnedRound(r.getGameType(), r.getRoundKey()))
                      .toList();
              return new ChallengeSource(
                  rounds,
                  game.getGameMode(),
                  game.difficulty(),
                  result.gameState() == GameState.FINISHED ? result.score() : null,
                  result.maxScore(),
                  game.getChallengeId());
            });
  }

  /** Empty for an unknown game. */
  @Transactional(readOnly = true)
  public Optional<ChallengeLink> challengeLink(UUID gameId) {
    return gameRepository
        .findByPublicId(gameId)
        .map(
            game ->
                new ChallengeLink(
                    game.getChallengeId(),
                    game.getChallengeEntryId(),
                    // Only a game started from a challenge has a score to beat.
                    game.getChallengeScore() == null));
  }

  /**
   * Records the challenge a game has made, and the game's entry in it: null for an unfinished game,
   * whose entry is added when it finishes.
   */
  @Transactional
  public void linkChallenge(UUID gameId, long challengeId, Long entryId) {
    gameRepository
        .findByPublicId(gameId)
        .ifPresent(game -> game.linkChallenge(challengeId, entryId));
  }

  @Transactional(readOnly = true)
  public Optional<GameRound> getGameRound(UUID gameId, int round) {
    return withRound(gameId, round, this::toResponse);
  }

  /**
   * Stores a guess the client recorded, as the list's spelling of a known place name. The server
   * doesn't check {@code correct}: the client checks answers. It publishes no statistics event,
   * which are recorded once per answered round.
   *
   * @return empty if the game or round doesn't exist
   */
  @Transactional
  public Optional<RoundGuessesResponse> recordGuess(
      UUID gameId, int round, String guess, boolean correct) {
    return withRound(
        gameId,
        round,
        (game, r) -> {
          if (rules.addGuess(r, game.difficulty(), guess, correct)) {
            gameRepository.save(game);
          }
          return new RoundGuessesResponse(recordedGuesses(r));
        });
  }

  /**
   * Stores that hint {@code hint} was taken after {@code guessesBefore} guesses. Like guesses, it
   * publishes no statistics event.
   *
   * @return empty if the game or round doesn't exist
   */
  @Transactional
  public Optional<RoundHintsResponse> recordHint(
      UUID gameId, int round, int hint, int guessesBefore) {
    return withRound(
        gameId,
        round,
        (game, r) -> {
          if (rules.addHint(r, hint, guessesBefore)) {
            gameRepository.save(game);
          }
          return new RoundHintsResponse(List.copyOf(r.getHintsTakenAt()));
        });
  }

  private static List<RecordedGuess> recordedGuesses(GameRoundEntity round) {
    return round.getGuesses().stream()
        .map(g -> new RecordedGuess(g.getGuess(), g.isCorrect()))
        .toList();
  }

  @Transactional
  public Optional<RoundAnswerResponse> submitAnswer(
      UUID gameId,
      int round,
      AnswerState answerState,
      int hintsUsed,
      Integer wrongGuesses,
      Integer answersFound) {
    if (answerState == AnswerState.UNANSWERED) {
      throw new BadRequestException("A round can't be answered with " + answerState);
    }

    return withRound(
        gameId,
        round,
        (game, r) -> answer(game, r, answerState, hintsUsed, wrongGuesses, answersFound));
  }

  private RoundAnswerResponse answer(
      GameEntity game,
      GameRoundEntity round,
      AnswerState answerState,
      int hintsUsed,
      Integer wrongGuesses,
      Integer answersFound) {
    // Wrong guesses aren't checked against the stored guesses: a guess request lost on the
    // network would otherwise block a real answer.
    rules.validateAnswer(
        round, game.difficulty(), answerState, hintsUsed, wrongGuesses, answersFound);
    // The hints that count are at least those recorded, so a client can't report fewer. More is
    // accepted, because a hint request may have been lost. This is worked out before the repeat
    // check, so a retry is still a no-op.
    int effectiveHints = Math.max(hintsUsed, round.getHintsTakenAt().size());
    Integer effectiveFound = effectiveAnswersFound(round, answerState, answersFound);
    if (rules.recordAnswer(round, answerState, effectiveHints, wrongGuesses, effectiveFound)) {
      gameRepository.save(game);
      publishRoundAnswered(game, round);
      // This is the first answer to the round, so a repeat never gets here.
      if (allAnswered(game)) {
        finished(game);
      }
    }
    return toAnswerResponse(game, round);
  }

  /**
   * Counts a game whose last round was just answered. The daily score and a challenge entry are
   * written in this transaction, so a rolled-back answer rolls them back too; the event is handled
   * after the commit.
   */
  private void finished(GameEntity game) {
    GameResult result = GameResults.of(game);
    if (game.getDailyDate() != null) {
      dailyScores.recordFinished(
          game.getDailyDate(), game.difficulty(), result.score(), result.maxScore());
    }
    // A challenge made from a finished game already has that game's entry; one made before the
    // end doesn't. An expired challenge has nulled the id.
    Long challengeId = game.getChallengeId();
    GameFinished.ChallengeEntry added = null;
    if (challengeId != null && game.getChallengeEntryId() == null) {
      long entryId = challengeEntries.insert(challengeId, result.score());
      game.linkChallenge(challengeId, entryId);
      added =
          new GameFinished.ChallengeEntry(
              challengeEntries.rank(entryId) <= ChallengeService.TABLE_SIZE,
              challengeEntries.count(challengeId));
    }
    events.publishEvent(
        new GameFinished(
            game.origin(),
            game.getDifficulty(),
            result.score(),
            result.maxScore(),
            game.getChallengeScore(),
            added));
  }

  /**
   * The answers found that count: all of them for a correct round, otherwise the larger of what
   * the client reported and the correct guesses recorded (a guess request may have been lost, and
   * the client checks answers anyway), below the answer count. Null if the client didn't say and no
   * correct guess was recorded. Worked out before the repeat check, so a retry is still a no-op.
   */
  private static Integer effectiveAnswersFound(
      GameRoundEntity round, AnswerState answerState, Integer reported) {
    int answerCount = round.getGameType().answerCount();
    if (answerState == AnswerState.CORRECT) {
      return answerCount;
    }
    int recorded = (int) round.getGuesses().stream().filter(g -> g.isCorrect()).count();
    if (reported == null && recorded == 0) {
      return null;
    }
    return Math.min(Math.max(reported == null ? 0 : reported, recorded), answerCount - 1);
  }

  private static boolean allAnswered(GameEntity game) {
    return game.getRounds().stream().noneMatch(r -> r.getAnswerState() == AnswerState.UNANSWERED);
  }

  /**
   * Tells the usage statistics a round was answered. The event is handled after this transaction
   * commits.
   */
  private void publishRoundAnswered(GameEntity game, GameRoundEntity round) {
    events.publishEvent(
        new RoundAnswered(
            game.getPlayId(),
            game.getGameMode(),
            game.getRounds().size(),
            round.getRoundNumber(),
            round.getGameType(),
            round.getRoundKey(),
            round.getAnswerState(),
            round.getHintsUsed(),
            round.getWrongGuesses(),
            round.getAnswersFound(),
            LocalDate.now(ZoneOffset.UTC),
            game.getDifficulty() == null ? null : game.getDifficulty() == Difficulty.HARD,
            game.getDifficulty()));
  }

  private <T> Optional<T> withRound(
      UUID gameId, int round, BiFunction<GameEntity, GameRoundEntity, T> action) {
    return gameRepository
        .findByPublicId(gameId)
        .flatMap(game -> findRound(game, round).map(r -> action.apply(game, r)));
  }

  private static Optional<GameRoundEntity> findRound(GameEntity game, int roundNumber) {
    return game.getRounds().stream().filter(r -> r.getRoundNumber() == roundNumber).findFirst();
  }

  private GameRound toResponse(GameEntity game, GameRoundEntity round) {
    String roundKey = placeNames.currentRoundKey(round.getRoundKey());
    GameData data = generators.rebuild(round.getGameType(), roundKey);
    return new GameRound(
        GameTypeResponse.from(round.getGameType(), game.difficulty()),
        objectMapper.writeValueAsString(data),
        game.getRounds().size(),
        round.getAnswerState(),
        round.getHintsUsed(),
        GameResults.pointsFor(round, game.difficulty()),
        GameResults.of(game),
        recordedGuesses(round),
        List.copyOf(round.getHintsTakenAt()),
        game.difficulty().name(),
        game.difficulty() == Difficulty.EASY && round.getGameType().showsContinentOnEasy()
            ? roundContinents.of(data)
            : List.of());
  }

  /** The answer's response has no round data, so it needs no rebuild and no serialising. */
  private static RoundAnswerResponse toAnswerResponse(GameEntity game, GameRoundEntity round) {
    return new RoundAnswerResponse(
        round.getAnswerState(),
        round.getHintsUsed(),
        GameResults.pointsFor(round, game.difficulty()),
        GameResults.of(game));
  }
}
