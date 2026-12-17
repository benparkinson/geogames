package com.parkinson.benjamin.geogames.service.report;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameOrigin;
import com.parkinson.benjamin.geogames.model.stats.RoundResult;
import com.parkinson.benjamin.geogames.service.stats.GamesStartedStore;
import com.parkinson.benjamin.geogames.service.stats.RoundStatsStore;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;

// The full context, because it runs the Flyway migrations on the in-memory H2 that the tests use.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
class UsageReportQueriesTest {

  // Dates no other test uses: the tables are shared by every cached context.
  private static final LocalDate D = LocalDate.of(2003, 5, 10);

  @Autowired private UsageReportQueries queries;
  @Autowired private RoundStatsStore rounds;
  @Autowired private GamesStartedStore started;
  @Autowired private JdbcClient jdbc;

  @BeforeEach
  @AfterEach
  void clean() {
    jdbc.sql(
            "delete from stat_round where game_id in"
                + " (select id from stat_game where played_on between :from and :to)")
        .param("from", D.minusDays(10))
        .param("to", D.plusDays(2))
        .update();
    jdbc.sql("delete from stat_game where played_on between :from and :to")
        .param("from", D.minusDays(10))
        .param("to", D.plusDays(2))
        .update();
    jdbc.sql("delete from stat_games_started where started_on between :from and :to")
        .param("from", D.minusDays(10))
        .param("to", D.plusDays(2))
        .update();
    jdbc.sql("delete from daily_score_by_difficulty where challenge_date = :d")
        .param("d", D)
        .update();
    jdbc.sql("delete from challenge where created_on between :from and :to")
        .param("from", D.minusDays(1))
        .param("to", D.plusDays(1))
        .update();
  }

  private void round(
      LocalDate day,
      UUID game,
      String mode,
      int roundsInGame,
      int number,
      String state,
      int hints,
      int points) {
    rounds.insert(
        new RoundResult(
            day,
            game,
            mode,
            roundsInGame,
            number,
            "TRIPOINT",
            "tripoint:report-" + game + "-" + number,
            state,
            hints,
            0,
            3,
            5,
            points,
            null,
            Difficulty.NORMAL));
  }

  private void challenge(LocalDate createdOn) {
    jdbc.sql(
            "insert into challenge (public_id, game_mode, difficulty, rounds, max_score,"
                + " created_on, last_used_on) values (:id, 'RANDOM', 'NORMAL', '[]', 100, :d, :d)")
        .param("id", UUID.randomUUID())
        .param("d", createdOn)
        .update();
  }

  @Test
  void countsOnlyTheDayAndComparesWithTheDaysBefore() {
    // D: one finished game of two rounds and one played, not finished (1 of 3 rounds).
    UUID finished = UUID.randomUUID();
    round(D, finished, "RANDOM", 2, 0, "CORRECT", 1, 18);
    round(D, finished, "RANDOM", 2, 1, "GAVE_UP", 2, 0);
    round(D, UUID.randomUUID(), "TRIPOINT", 3, 0, "CORRECT", 0, 10);
    // D-1 and D-3: finished games, in the 7-day average. D+1: must not count.
    round(D.minusDays(1), UUID.randomUUID(), "RANDOM", 1, 0, "CORRECT", 0, 20);
    round(D.minusDays(3), UUID.randomUUID(), "RANDOM", 1, 0, "CORRECT", 0, 20);
    round(D.plusDays(1), UUID.randomUUID(), "RANDOM", 1, 0, "CORRECT", 0, 20);

    var games = queries.read(D, Optional.empty()).games();

    assertThat(games.played()).isEqualTo(2);
    assertThat(games.finished()).isEqualTo(1);
    assertThat(games.previousDayFinished()).isEqualTo(1);
    assertThat(games.weekAverageFinished()).isCloseTo(2 / 7.0, within(0.0001));
    assertThat(games.byMode())
        .extracting("mode", "played", "finished")
        .containsExactly(
            org.assertj.core.groups.Tuple.tuple("RANDOM", 1L, 1L),
            org.assertj.core.groups.Tuple.tuple("TRIPOINT", 1L, 0L));

    var byType = queries.read(D, Optional.empty()).rounds();
    assertThat(byType).hasSize(1);
    assertThat(byType.get(0).rounds()).isEqualTo(3);
    assertThat(byType.get(0).correct()).isEqualTo(2);
    assertThat(byType.get(0).averageHints()).isCloseTo(1.0, within(0.0001));
    assertThat(byType.get(0).averagePoints()).isCloseTo(28 / 3.0, within(0.0001));
  }

  @Test
  void countsGamesStartedByOriginAndDifficulty() {
    started.increment(D, GameOrigin.FREE_PLAY, Difficulty.HARD);
    started.increment(D, GameOrigin.FREE_PLAY, Difficulty.HARD);
    started.increment(D, GameOrigin.FREE_PLAY, Difficulty.HARD);
    started.increment(D, GameOrigin.DAILY, null);
    started.increment(D.minusDays(1), GameOrigin.DAILY, Difficulty.NORMAL);
    started.increment(D.minusDays(5), GameOrigin.DAILY, Difficulty.NORMAL);
    started.increment(D.plusDays(1), GameOrigin.DAILY, Difficulty.NORMAL);

    var result = queries.read(D, Optional.empty()).started();

    assertThat(result.total()).isEqualTo(4);
    assertThat(result.byOrigin()).containsEntry("FREE_PLAY", 3L).containsEntry("DAILY", 1L);
    assertThat(result.byDifficulty()).containsEntry("HARD", 3L).containsEntry("UNKNOWN", 1L);
    assertThat(result.previousDay()).isEqualTo(1);
    assertThat(result.weekAverage()).isCloseTo(2 / 7.0, within(0.0001));
  }

  @Test
  void readsTheDailyLeaderboardsAndTheChallengesSharedThatDay() {
    jdbc.sql(
            "insert into daily_score_by_difficulty (challenge_date, difficulty, players,"
                + " score_total) values (:d, 'NORMAL', 2, 150), (:d, 'EASY', 1, 50)")
        .param("d", D)
        .update();
    challenge(D);
    challenge(D);
    challenge(D.minusDays(1));
    challenge(D.plusDays(1));

    var report = queries.read(D, Optional.empty());

    assertThat(report.daily())
        .extracting("difficulty", "players", "averageScore")
        .containsExactly(
            org.assertj.core.groups.Tuple.tuple("EASY", 1L, 50.0),
            org.assertj.core.groups.Tuple.tuple("NORMAL", 2L, 75.0));
    assertThat(report.challengesShared()).isEqualTo(2);
    assertThat(report.gamesInDatabase()).isNotNegative();
  }
}
