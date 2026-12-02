package com.parkinson.benjamin.geogames.dao;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/** V21 doubles the totals stored while rounds were scored out of 10. */
class ScoreOutOfTwentyMigrationTest {

  private static Flyway flyway(DataSource dataSource, String target) {
    return Flyway.configure()
        .dataSource(dataSource)
        .locations("classpath:db/migration")
        .target(target)
        .load();
  }

  @Test
  void storedTotalsAreDoubled() {
    DataSource dataSource =
        new DriverManagerDataSource(
            "jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=PostgreSQL;DB_CLOSE_DELAY=-1", "sa", "");
    flyway(dataSource, "20").migrate();
    JdbcTemplate jdbc = new JdbcTemplate(dataSource);
    jdbc.update(
        "insert into daily_score_by_difficulty"
            + " (challenge_date, difficulty, players, score_total, bucket_3)"
            + " values (date '2026-11-30', 'NORMAL', 3, 90, 3)");
    jdbc.update(
        "insert into challenge"
            + " (public_id, game_mode, difficulty, rounds, max_score, created_on, last_used_on)"
            + " values (?, 'TRIPOINT', 'NORMAL', '[]', 30, date '2026-11-30', date '2026-11-30')",
        UUID.randomUUID());
    long challengeId = jdbc.queryForObject("select id from challenge", Long.class);
    jdbc.update("insert into challenge_entry (challenge_id, score) values (?, 17)", challengeId);
    jdbc.update(
        "insert into game_entity (public_id, created_at, play_id, game_mode, challenge_score)"
            + " values (?, current_timestamp, ?, 'TRIPOINT', 17)",
        UUID.randomUUID(),
        UUID.randomUUID());
    jdbc.update(
        "insert into game_entity (public_id, created_at, play_id, game_mode)"
            + " values (?, current_timestamp, ?, 'TRIPOINT')",
        UUID.randomUUID(),
        UUID.randomUUID());

    flyway(dataSource, "21").migrate();

    assertThat(
            jdbc.queryForMap(
                "select players, score_total, bucket_3 from daily_score_by_difficulty"))
        .containsEntry("PLAYERS", 3)
        .containsEntry("SCORE_TOTAL", 180)
        .containsEntry("BUCKET_3", 3);
    assertThat(jdbc.queryForObject("select max_score from challenge", Integer.class)).isEqualTo(60);
    assertThat(jdbc.queryForObject("select score from challenge_entry", Integer.class))
        .isEqualTo(34);
    assertThat(
            jdbc.queryForList(
                "select challenge_score from game_entity order by challenge_score", Integer.class))
        .containsExactly(null, 34);
  }
}
