package com.parkinson.benjamin.geogames;

import static org.awaitility.Awaitility.await;

import com.parkinson.benjamin.geogames.dao.GameEntity;
import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameType;
import com.parkinson.benjamin.geogames.service.GameService;
import com.parkinson.benjamin.geogames.service.daily.PinnedRound;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Games are counted after their creation commits, on the stats thread. Deliberately not
 * {@code @Transactional}: a test transaction never commits, so the listener would never run. The
 * table is shared with other tests, so each test compares with the count before it.
 */
@SpringBootTest
class GamesStartedIT {

  private static final List<PinnedRound> ROUNDS =
      List.of(new PinnedRound(GameType.TRIPOINT, "tripoint:games-started"));

  @Autowired private GameService games;
  @Autowired private JdbcClient jdbc;
  @Autowired private Clock clock;

  private int count(String origin, String difficulty) {
    return jdbc.sql(
            "select coalesce(sum(games), 0) from stat_games_started"
                + " where started_on = :d and origin = :o and difficulty = :f")
        .param("d", LocalDate.now(clock))
        .param("o", origin)
        .param("f", difficulty)
        .query(Integer.class)
        .single();
  }

  private void startsOne(String origin, String difficulty, Runnable start) {
    int before = count(origin, difficulty);
    start.run();
    await().atMost(Duration.ofSeconds(10)).until(() -> count(origin, difficulty) == before + 1);
  }

  @Test
  void aFreePlayGameAddsOne() {
    startsOne(
        "FREE_PLAY", "HARD", () -> games.createGame(ROUNDS, "TRIPOINT", Difficulty.HARD, null));
  }

  @Test
  void aDailyGameAddsOne() {
    startsOne(
        "DAILY",
        "EASY",
        () -> games.createGame(ROUNDS, "DAILY", Difficulty.EASY, LocalDate.now(clock)));
  }

  @Test
  void anIntroGameAddsOne() {
    startsOne(
        "INTRO",
        "NORMAL",
        () -> games.createGame(ROUNDS, GameEntity.INTRO_GAME_MODE, Difficulty.NORMAL, null));
  }

  @Test
  void aChallengeGameWithNoDifficultyIsCountedAsUnknown() {
    startsOne(
        "CHALLENGE", "UNKNOWN", () -> games.createGame(ROUNDS, "TRIPOINT", null, null, 50, null));
  }
}
