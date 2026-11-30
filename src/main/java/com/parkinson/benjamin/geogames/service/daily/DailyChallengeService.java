package com.parkinson.benjamin.geogames.service.daily;

import com.parkinson.benjamin.geogames.api.BadRequestException;
import com.parkinson.benjamin.geogames.api.DailyChallengeResponse;
import com.parkinson.benjamin.geogames.api.DailyGameResponse;
import com.parkinson.benjamin.geogames.api.DailyScoreResponse;
import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.Scoring;
import com.parkinson.benjamin.geogames.service.GameService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Makes a game from a date's pinned rounds. Each call makes a new game (answers are stored per
 * game); the rounds are the same for everyone on that date.
 *
 * <p>Not {@code @Transactional}: {@link DailyChallengeStore} must commit its own insert, and the
 * game is created in its own transaction by {@link GameService#createGame(List, String, Difficulty, LocalDate)}.
 */
@Service
public class DailyChallengeService {

  /** The date of Daily #1. */
  public static final LocalDate DAILY_EPOCH = LocalDate.of(2026, 11, 17);

  public static final String GAME_MODE = "DAILY";

  private final Clock clock;
  private final DailyRoundPicker picker;
  private final DailyChallengeStore store;
  private final DailyHistoryLoader historyLoader;
  private final GameService gameService;
  private final DailyScoreStore scores;

  public DailyChallengeService(
      Clock clock,
      DailyRoundPicker picker,
      DailyChallengeStore store,
      DailyHistoryLoader historyLoader,
      GameService gameService,
      DailyScoreStore scores) {
    this.clock = clock;
    this.picker = picker;
    this.store = store;
    this.historyLoader = historyLoader;
    this.gameService = gameService;
    this.scores = scores;
  }

  /**
   * @param requested the player's local date, or empty for the server's UTC date. Accepted within
   *     one day of the server's UTC date, which covers every time zone (UTC-12 to UTC+14).
   * @param difficulty how the game is played, or null if the client did not say
   * @throws BadRequestException if the date is out of range
   */
  public DailyGameResponse createDailyGame(Optional<LocalDate> requested, Difficulty difficulty) {
    LocalDate date = validDate(requested, false);
    List<PinnedRound> rounds =
        store.findOrCreate(
            date,
            () ->
                picker.pick(date, historyLoader.load(date)).stream().map(PinnedRound::of).toList());
    // The totals row must exist before any game for the date can finish.
    scores.ensureDay(date, difficulty);
    UUID id = gameService.createGame(rounds, GAME_MODE, difficulty, date).id();
    return new DailyGameResponse(id, date, number(date));
  }

  /**
   * The game types of a date's stored challenge, or empty if nobody has asked for that date yet.
   * Never generates a challenge. The date is checked like a new game's.
   *
   * @throws IllegalArgumentException if the date is out of range
   */
  public Optional<DailyChallengeResponse> challenge(LocalDate requested) {
    LocalDate date = validDate(Optional.of(requested), false);
    return store
        .find(date)
        .map(
            rounds ->
                new DailyChallengeResponse(
                    date, number(date), rounds.stream().map(r -> r.gameType().name()).toList()));
  }

  /**
   * The day's totals for one leaderboard: zeros when no game has finished. The date is checked like a
   * new game's.
   *
   * @throws BadRequestException if the date is out of range
   */
  public DailyScoreResponse score(LocalDate requested, Difficulty difficulty) {
    LocalDate date = validDate(Optional.of(requested), true);
    DailyScore score = scores.find(date, difficulty);
    Double average =
        score.players() == 0
            ? null
            : Math.round(10.0 * score.scoreTotal() / score.players()) / 10.0;
    return new DailyScoreResponse(
        date,
        difficulty.name(),
        score.players(),
        average,
        DailyRoundPicker.DAILY_ROUNDS * Scoring.MAX_ROUND_POINTS,
        score.buckets());
  }

  private LocalDate validDate(Optional<LocalDate> requested, boolean pastAllowed) {
    LocalDate today = LocalDate.now(clock);
    LocalDate date = requested.orElse(today);
    if (Math.abs(ChronoUnit.DAYS.between(today, date)) > 1
        && !(pastAllowed && date.isBefore(today))) {
      throw new BadRequestException("That date is too far from today: " + date);
    }
    if (date.isBefore(DAILY_EPOCH)) {
      throw new BadRequestException("There is no daily challenge before " + DAILY_EPOCH);
    }
    return date;
  }

  static long number(LocalDate date) {
    return ChronoUnit.DAYS.between(DAILY_EPOCH, date) + 1;
  }
}
