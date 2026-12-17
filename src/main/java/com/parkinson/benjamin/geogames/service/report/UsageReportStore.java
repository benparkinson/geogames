package com.parkinson.benjamin.geogames.service.report;

import java.time.LocalDate;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Claims a report date so that one instance sends it. Deliberately not transactional, as {@code
 * DailyChallengeStore}: a lost insert race is a {@link DuplicateKeyException}, which on Postgres
 * would abort a surrounding transaction.
 */
@Component
public class UsageReportStore {

  private final JdbcClient jdbc;

  public UsageReportStore(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** True when this call made the claim; false when another instance already had it. */
  public boolean claim(LocalDate date) {
    try {
      jdbc.sql("insert into usage_report (report_date) values (:date)")
          .param("date", date)
          .update();
      return true;
    } catch (DuplicateKeyException alreadyClaimed) {
      return false;
    }
  }

  /** Gives the claim back after a failed send, so a later tick can try again. */
  public void release(LocalDate date) {
    jdbc.sql("delete from usage_report where report_date = :date").param("date", date).update();
  }
}
