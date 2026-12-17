package com.parkinson.benjamin.geogames.service.report;

import com.parkinson.benjamin.geogames.service.ratelimit.DailyNetworks.NetworkCount;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** The numbers of one UTC day's usage email. Totals only: nothing about a game or a player. */
public record UsageReport(
    LocalDate date,
    Started started,
    Optional<NetworkCount> networks,
    Games games,
    List<RoundsByType> rounds,
    long dailyNumber,
    List<DailyScore> daily,
    long challengesShared,
    long gamesInDatabase) {

  /** Games started on the day, by origin and by difficulty, with two comparisons. */
  public record Started(
      long total,
      Map<String, Long> byOrigin,
      Map<String, Long> byDifficulty,
      long previousDay,
      double weekAverage) {}

  /** Games played (a first answer on the day) and finished (every round answered). */
  public record Games(
      long played,
      long finished,
      long previousDayFinished,
      double weekAverageFinished,
      List<ModeRow> byMode) {}

  public record ModeRow(String mode, long played, long finished) {}

  public record RoundsByType(
      String gameType, long rounds, long correct, double averageHints, double averagePoints) {}

  public record DailyScore(String difficulty, long players, double averageScore) {}
}
