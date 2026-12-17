package com.parkinson.benjamin.geogames.service.stats;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameOrigin;
import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;

// The full context, because it runs the Flyway migrations on the in-memory H2 that the tests use.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
class GamesStartedStoreTest {

  // A date no other test uses, as the table is shared by every cached context.
  private static final LocalDate DATE = LocalDate.of(2001, 2, 3);

  @Autowired private GamesStartedStore store;
  @Autowired private JdbcClient jdbc;

  @AfterEach
  void clean() {
    jdbc.sql("delete from stat_games_started where started_on = :d").param("d", DATE).update();
  }

  private int games(String origin, String difficulty) {
    return jdbc.sql(
            "select coalesce(sum(games), 0) from stat_games_started"
                + " where started_on = :d and origin = :o and difficulty = :f")
        .param("d", DATE)
        .param("o", origin)
        .param("f", difficulty)
        .query(Integer.class)
        .single();
  }

  @Test
  void theFirstIncrementMakesTheRowAndTheSecondAddsToIt() {
    store.increment(DATE, GameOrigin.FREE_PLAY, Difficulty.HARD);
    assertThat(games("FREE_PLAY", "HARD")).isEqualTo(1);

    store.increment(DATE, GameOrigin.FREE_PLAY, Difficulty.HARD);
    store.increment(DATE, GameOrigin.DAILY, Difficulty.HARD);

    assertThat(games("FREE_PLAY", "HARD")).isEqualTo(2);
    assertThat(games("DAILY", "HARD")).isEqualTo(1);
  }

  @Test
  void aNullDifficultyIsStoredAsUnknownNotNormal() {
    store.increment(DATE, GameOrigin.CHALLENGE, null);

    assertThat(games("CHALLENGE", "UNKNOWN")).isEqualTo(1);
    assertThat(games("CHALLENGE", "NORMAL")).isZero();
  }
}
