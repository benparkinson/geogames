package com.parkinson.benjamin.geogames.service.report;

import com.parkinson.benjamin.geogames.service.daily.DailyChallengeService;
import com.parkinson.benjamin.geogames.service.ratelimit.DailyNetworks.NetworkCount;
import com.parkinson.benjamin.geogames.service.report.UsageReport.DailyScore;
import com.parkinson.benjamin.geogames.service.report.UsageReport.Games;
import com.parkinson.benjamin.geogames.service.report.UsageReport.ModeRow;
import com.parkinson.benjamin.geogames.service.report.UsageReport.RoundsByType;
import com.parkinson.benjamin.geogames.service.report.UsageReport.Started;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Reads one UTC day's totals from the statistics tables. Read-only. */
@Component
public class UsageReportQueries {

  private static final List<String> DIFFICULTY_ORDER = List.of("EASY", "NORMAL", "HARD");

  private final JdbcClient jdbc;

  public UsageReportQueries(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public UsageReport read(LocalDate date, Optional<NetworkCount> networks) {
    return new UsageReport(
        date,
        started(date),
        networks,
        games(date),
        rounds(date),
        ChronoUnit.DAYS.between(DailyChallengeService.DAILY_EPOCH, date) + 1,
        daily(date),
        count("select count(*) from challenge where created_on = :d", date),
        jdbc.sql("select count(*) from game_entity").query(Long.class).single());
  }

  private Started started(LocalDate date) {
    Map<String, Long> byOrigin = new LinkedHashMap<>();
    Map<String, Long> byDifficulty = new LinkedHashMap<>();
    jdbc.sql(
            "select origin, difficulty, games from stat_games_started where started_on = :d"
                + " order by origin, difficulty")
        .param("d", date)
        .query(
            (rs, row) -> {
              long games = rs.getLong("games");
              byOrigin.merge(rs.getString("origin"), games, Long::sum);
              byDifficulty.merge(rs.getString("difficulty"), games, Long::sum);
              return games;
            })
        .list();
    List<String> known = DIFFICULTY_ORDER;
    Map<String, Long> sortedDifficulty = new LinkedHashMap<>();
    byDifficulty.entrySet().stream()
        .sorted(Comparator.comparingInt(e -> rank(known, e.getKey())))
        .forEach(e -> sortedDifficulty.put(e.getKey(), e.getValue()));
    long total = byOrigin.values().stream().mapToLong(Long::longValue).sum();
    return new Started(
        total,
        byOrigin,
        sortedDifficulty,
        startedBetween(date.minusDays(1), date.minusDays(1)),
        startedBetween(date.minusDays(7), date.minusDays(1)) / 7.0);
  }

  private static int rank(List<String> order, String name) {
    int index = order.indexOf(name);
    return index < 0 ? order.size() : index;
  }

  private long startedBetween(LocalDate from, LocalDate to) {
    return jdbc.sql(
            "select coalesce(sum(games), 0) from stat_games_started"
                + " where started_on between :from and :to")
        .param("from", from)
        .param("to", to)
        .query(Long.class)
        .single();
  }

  private Games games(LocalDate date) {
    List<ModeRow> byMode =
        jdbc.sql(
                "select m.name as mode, count(*) as played,"
                    + " sum(case when g.rounds_in_game = (select count(*) from stat_round r"
                    + " where r.game_id = g.id) then 1 else 0 end) as finished"
                    + " from stat_game g join stat_game_mode m on m.id = g.game_mode_id"
                    + " where g.played_on = :d group by m.name order by m.name")
            .param("d", date)
            .query(
                (rs, row) ->
                    new ModeRow(rs.getString("mode"), rs.getLong("played"), rs.getLong("finished")))
            .list();
    long played = byMode.stream().mapToLong(ModeRow::played).sum();
    long finished = byMode.stream().mapToLong(ModeRow::finished).sum();
    return new Games(
        played,
        finished,
        finishedBetween(date.minusDays(1), date.minusDays(1)),
        finishedBetween(date.minusDays(7), date.minusDays(1)) / 7.0,
        byMode);
  }

  private long finishedBetween(LocalDate from, LocalDate to) {
    return jdbc.sql(
            "select count(*) from stat_game g where g.played_on between :from and :to"
                + " and g.rounds_in_game = (select count(*) from stat_round r"
                + " where r.game_id = g.id)")
        .param("from", from)
        .param("to", to)
        .query(Long.class)
        .single();
  }

  private List<RoundsByType> rounds(LocalDate date) {
    return jdbc.sql(
            "select t.name as game_type, count(*) as rounds,"
                + " sum(case when a.name = 'CORRECT' then 1 else 0 end) as correct,"
                + " avg(r.hints_used * 1.0) as hints, avg(r.points * 1.0) as points"
                + " from stat_round r join stat_game g on g.id = r.game_id"
                + " join stat_game_type t on t.id = r.game_type_id"
                + " join stat_answer_state a on a.id = r.answer_state_id"
                + " where g.played_on = :d group by t.name order by count(*) desc, t.name")
        .param("d", date)
        .query(
            (rs, row) ->
                new RoundsByType(
                    rs.getString("game_type"),
                    rs.getLong("rounds"),
                    rs.getLong("correct"),
                    rs.getDouble("hints"),
                    rs.getDouble("points")))
        .list();
  }

  private List<DailyScore> daily(LocalDate date) {
    return jdbc
        .sql(
            "select difficulty, players, score_total from daily_score_by_difficulty"
                + " where challenge_date = :d")
        .param("d", date)
        .query(
            (rs, row) -> {
              long players = rs.getLong("players");
              return new DailyScore(
                  rs.getString("difficulty"),
                  players,
                  players == 0 ? 0 : rs.getLong("score_total") / (double) players);
            })
        .list()
        .stream()
        .sorted(Comparator.comparingInt(s -> rank(DIFFICULTY_ORDER, s.difficulty())))
        .toList();
  }

  private long count(String sql, LocalDate date) {
    return jdbc.sql(sql).param("d", date).query(Long.class).single();
  }
}
