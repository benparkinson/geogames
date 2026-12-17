package com.parkinson.benjamin.geogames.service.report;

import com.parkinson.benjamin.geogames.service.ratelimit.DailyNetworks.NetworkCount;
import com.parkinson.benjamin.geogames.service.report.UsageReport.DailyScore;
import com.parkinson.benjamin.geogames.service.report.UsageReport.ModeRow;
import com.parkinson.benjamin.geogames.service.report.UsageReport.RoundsByType;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;

/** Turns a {@link UsageReport} into the plain text of the email. Pure. */
public final class UsageReportFormatter {

  private static final DateTimeFormatter HOUR = DateTimeFormatter.ofPattern("HH:00");

  private UsageReportFormatter() {}

  public static String subject(UsageReport report) {
    return "Geoggernaut usage for %s: %s started, %s finished"
        .formatted(
            report.date(), number(report.started().total()), number(report.games().finished()));
  }

  public static String body(UsageReport report) {
    StringBuilder out = new StringBuilder();
    out.append("Geoggernaut usage for ").append(report.date()).append(" (UTC)\n");

    section(out, "Games started");
    var started = report.started();
    line(out, "Total", number(started.total()));
    line(out, "Day before", number(started.previousDay()));
    line(out, "7-day average", number(Math.round(started.weekAverage())));
    group(out, "By kind of game", started.byOrigin());
    group(out, "By difficulty", started.byDifficulty());

    section(out, "Different networks that started a game");
    out.append("  ").append(networks(report)).append('\n');

    section(out, "Games played and finished");
    var games = report.games();
    line(out, "Played", number(games.played()));
    line(
        out,
        "Finished",
        number(games.finished())
            + " ("
            + percent(games.finished(), games.played())
            + " of played)");
    line(out, "Finished, day before", number(games.previousDayFinished()));
    line(out, "Finished, 7-day average", number(Math.round(games.weekAverageFinished())));
    if (games.byMode().isEmpty()) {
      out.append("  By game mode: none\n");
    } else {
      out.append("  By game mode (played, finished)\n");
      int width = games.byMode().stream().mapToInt(m -> m.mode().length()).max().orElse(0);
      for (ModeRow mode : games.byMode()) {
        out.append(
            String.format(
                "    %-" + width + "s  %7s  %7s\n",
                mode.mode(),
                number(mode.played()),
                number(mode.finished())));
      }
    }

    section(out, "Rounds by game type");
    if (report.rounds().isEmpty()) {
      out.append("  none\n");
    } else {
      int width = report.rounds().stream().mapToInt(r -> r.gameType().length()).max().orElse(0);
      out.append(
          String.format(
              Locale.US,
              "    %-" + width + "s  %7s  %8s  %6s  %9s\n",
              "",
              "rounds",
              "correct",
              "hints",
              "points/20"));
      for (RoundsByType round : report.rounds()) {
        out.append(
            String.format(
                Locale.US,
                "    %-" + width + "s  %7s  %8s  %6.1f  %9.1f\n",
                round.gameType(),
                number(round.rounds()),
                percent(round.correct(), round.rounds()),
                round.averageHints(),
                round.averagePoints()));
      }
    }

    section(out, "Daily challenge #" + report.dailyNumber());
    if (report.daily().isEmpty()) {
      out.append("  no players\n");
    } else {
      for (DailyScore score : report.daily()) {
        out.append(
            String.format(
                Locale.US,
                "  %-8s  %7s players  average %.0f out of 100\n",
                score.difficulty(),
                number(score.players()),
                score.averageScore()));
      }
    }

    section(out, "Challenges shared");
    out.append("  ").append(number(report.challengesShared())).append('\n');

    section(out, "Games in the database now");
    out.append("  ").append(number(report.gamesInDatabase())).append('\n');
    return out.toString();
  }

  private static String networks(UsageReport report) {
    if (report.networks().isEmpty()) {
      return "not available (restarted)";
    }
    NetworkCount count = report.networks().get();
    String text = number(count.count()) + (count.capped() ? "+" : "");
    if (count.countingSince() != null) {
      text += " since " + HOUR.format(count.countingSince()) + " UTC (restart)";
    }
    return text;
  }

  private static void section(StringBuilder out, String title) {
    out.append('\n').append(title.toUpperCase(Locale.ROOT)).append('\n');
  }

  private static void line(StringBuilder out, String label, String value) {
    out.append(String.format("  %-24s%s\n", label, value));
  }

  private static void group(StringBuilder out, String title, Map<String, Long> values) {
    if (values.isEmpty()) {
      out.append("  ").append(title).append(": none\n");
      return;
    }
    out.append("  ").append(title).append('\n');
    int width = values.keySet().stream().mapToInt(String::length).max().orElse(0);
    values.forEach(
        (name, games) ->
            out.append(String.format("    %-" + width + "s  %7s\n", name, number(games))));
  }

  static String number(long value) {
    return String.format(Locale.US, "%,d", value);
  }

  static String percent(long part, long whole) {
    return whole == 0 ? "0%" : Math.round(100.0 * part / whole) + "%";
  }
}
