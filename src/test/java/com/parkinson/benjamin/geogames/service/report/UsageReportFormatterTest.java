package com.parkinson.benjamin.geogames.service.report;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.service.ratelimit.DailyNetworks.NetworkCount;
import com.parkinson.benjamin.geogames.service.report.UsageReport.DailyScore;
import com.parkinson.benjamin.geogames.service.report.UsageReport.Games;
import com.parkinson.benjamin.geogames.service.report.UsageReport.ModeRow;
import com.parkinson.benjamin.geogames.service.report.UsageReport.RoundsByType;
import com.parkinson.benjamin.geogames.service.report.UsageReport.Started;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class UsageReportFormatterTest {

  private static Map<String, Long> map(Object... pairs) {
    Map<String, Long> result = new LinkedHashMap<>();
    for (int i = 0; i < pairs.length; i += 2) {
      result.put((String) pairs[i], ((Number) pairs[i + 1]).longValue());
    }
    return result;
  }

  private static UsageReport report(Optional<NetworkCount> networks) {
    return new UsageReport(
        LocalDate.of(2026, 12, 16),
        new Started(
            1412,
            map("FREE_PLAY", 1000, "DAILY", 400, "CHALLENGE", 12),
            map("EASY", 100, "NORMAL", 1200, "HARD", 112),
            1380,
            1350.4),
        networks,
        new Games(
            900,
            687,
            650,
            640.2,
            List.of(new ModeRow("RANDOM", 500, 400), new ModeRow("TRIPOINT", 400, 287))),
        List.of(
            new RoundsByType("TRIPOINT", 2500, 1500, 0.84, 11.26),
            new RoundsByType("LAKES_BY_SHAPE", 100, 50, 1.0, 9.0)),
        30,
        List.of(new DailyScore("EASY", 20, 71.5), new DailyScore("NORMAL", 300, 64.2)),
        15,
        8123);
  }

  @Test
  void theSubjectNamesTheDayAndTheTwoTotals() {
    assertThat(UsageReportFormatter.subject(report(Optional.empty())))
        .isEqualTo("Geoggernaut usage for 2026-12-16: 1,412 started, 687 finished");
  }

  @Test
  void theBodyHasEverySectionInOrder() {
    String body =
        UsageReportFormatter.body(report(Optional.of(new NetworkCount(321, false, null))));

    assertThat(body)
        .isEqualTo(
            """
            Geoggernaut usage for 2026-12-16 (UTC)

            GAMES STARTED
              Total                   1,412
              Day before              1,380
              7-day average           1,350
              By kind of game
                FREE_PLAY    1,000
                DAILY          400
                CHALLENGE       12
              By difficulty
                EASY        100
                NORMAL    1,200
                HARD        112

            DIFFERENT NETWORKS THAT STARTED A GAME
              321

            GAMES PLAYED AND FINISHED
              Played                  900
              Finished                687 (76% of played)
              Finished, day before    650
              Finished, 7-day average 640
              By game mode (played, finished)
                RANDOM        500      400
                TRIPOINT      400      287

            ROUNDS BY GAME TYPE
                                 rounds   correct   hints  points/20
                TRIPOINT          2,500       60%     0.8       11.3
                LAKES_BY_SHAPE      100       50%     1.0        9.0

            DAILY CHALLENGE #30
              EASY           20 players  average 72 out of 100
              NORMAL        300 players  average 64 out of 100

            CHALLENGES SHARED
              15

            GAMES IN THE DATABASE NOW
              8,123
            """);
  }

  @Test
  void aRestartedInstanceSaysFromWhenItCounted() {
    String body =
        UsageReportFormatter.body(
            report(Optional.of(new NetworkCount(40, false, LocalTime.of(9, 0)))));

    assertThat(body).contains("  40 since 09:00 UTC (restart)\n");
  }

  @Test
  void aCappedCountHasAPlus() {
    String body =
        UsageReportFormatter.body(report(Optional.of(new NetworkCount(20_000, true, null))));

    assertThat(body).contains("  20,000+\n");
  }

  @Test
  void aDayWithNoCountSaysItIsNotAvailable() {
    assertThat(UsageReportFormatter.body(report(Optional.empty())))
        .contains("  not available (restarted)\n");
  }

  @Test
  void emptySectionsSaySoAndDoNotDivideByZero() {
    UsageReport empty =
        new UsageReport(
            LocalDate.of(2026, 12, 16),
            new Started(0, Map.of(), Map.of(), 0, 0),
            Optional.empty(),
            new Games(0, 0, 0, 0, List.of()),
            List.of(),
            30,
            List.of(),
            0,
            0);

    String body = UsageReportFormatter.body(empty);

    assertThat(body)
        .contains("By kind of game: none")
        .contains("By difficulty: none")
        .contains("By game mode: none")
        .contains("(0% of played)")
        .contains("ROUNDS BY GAME TYPE\n  none\n")
        .contains("DAILY CHALLENGE #30\n  no players\n");
  }
}
