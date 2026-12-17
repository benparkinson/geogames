package com.parkinson.benjamin.geogames.service.stats;

import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameOrigin;
import java.time.LocalDate;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Counts the games started per UTC day, origin and difficulty in {@code stat_games_started}.
 *
 * <p>Deliberately not transactional, as {@link RoundStatsStore}: the row is ensured by an insert
 * that may lose a race with another instance (a {@link DuplicateKeyException}, which is fine), and
 * on Postgres a failed statement would abort a surrounding transaction. Then {@code games = games
 * + 1} is atomic in the database.
 */
@Component
public class GamesStartedStore {

  static final String UNKNOWN = "UNKNOWN";

  private final JdbcClient jdbc;

  public GamesStartedStore(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Adds one game. A null difficulty is counted as {@code UNKNOWN}, never as Normal. */
  public void increment(LocalDate date, GameOrigin origin, Difficulty difficulty) {
    String difficultyName = difficulty == null ? UNKNOWN : difficulty.name();
    try {
      jdbc.sql(
              "insert into stat_games_started (started_on, origin, difficulty, games)"
                  + " values (:date, :origin, :difficulty, 0)")
          .param("date", date)
          .param("origin", origin.name())
          .param("difficulty", difficultyName)
          .update();
    } catch (DuplicateKeyException alreadyThere) {
      // The row exists: add to it.
    }
    jdbc.sql(
            "update stat_games_started set games = games + 1"
                + " where started_on = :date and origin = :origin and difficulty = :difficulty")
        .param("date", date)
        .param("origin", origin.name())
        .param("difficulty", difficultyName)
        .update();
  }
}
