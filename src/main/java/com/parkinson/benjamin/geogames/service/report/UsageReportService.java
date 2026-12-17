package com.parkinson.benjamin.geogames.service.report;

import com.parkinson.benjamin.geogames.service.ratelimit.DailyNetworks;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Emails a plain-text summary of the previous UTC day once it is {@code send-after} past midnight.
 *
 * <p>A tick every {@code geogames.usage-report.check} does nothing, and never touches the database
 * (Neon wakes once a day), unless yesterday hasn't been reported by this instance. Several
 * instances overlap in a deploy, so the date is claimed in {@code usage_report} first: only the
 * instance whose insert wins sends. A failed send gives the claim back and is tried again on a
 * later tick, three times at most for a date.
 */
@Service
@ConditionalOnProperty(name = "geogames.usage-report.enabled", havingValue = "true")
public class UsageReportService {

  private static final Logger log = LoggerFactory.getLogger(UsageReportService.class);

  static final int MAX_ATTEMPTS = 3;

  private final Clock clock;
  private final UsageReportStore store;
  private final UsageReportQueries queries;
  private final DailyNetworks networks;
  private final JavaMailSender mail;
  private final Duration sendAfter;
  private final String from;
  private final String to;

  private LocalDate lastReported;
  private LocalDate attemptsDate;
  private int attempts;

  public UsageReportService(
      Clock clock,
      UsageReportStore store,
      UsageReportQueries queries,
      DailyNetworks networks,
      JavaMailSender mail,
      @Value("${geogames.usage-report.send-after:PT15M}") Duration sendAfter,
      @Value("${geogames.usage-report.from:hello@geoggernaut.com}") String from,
      @Value("${geogames.usage-report.to:hello@geoggernaut.com}") String to) {
    this.clock = clock;
    this.store = store;
    this.queries = queries;
    this.networks = networks;
    this.mail = mail;
    this.sendAfter = sendAfter;
    this.from = from;
    this.to = to;
  }

  @Scheduled(
      initialDelayString = "${geogames.usage-report.initial-delay:PT1M}",
      fixedDelayString = "${geogames.usage-report.check:PT5M}")
  public synchronized void tick() {
    Instant now = clock.instant();
    LocalDate today = now.atZone(ZoneOffset.UTC).toLocalDate();
    LocalDate date = today.minusDays(1);
    if (date.equals(lastReported)
        || now.isBefore(today.atStartOfDay(ZoneOffset.UTC).toInstant().plus(sendAfter))) {
      return;
    }
    if (!date.equals(attemptsDate)) {
      attemptsDate = date;
      attempts = 0;
    }
    if (attempts >= MAX_ATTEMPTS) {
      return;
    }
    attempts++;
    boolean claimed = false;
    try {
      claimed = store.claim(date);
      if (!claimed) {
        lastReported = date;
        return;
      }
      UsageReport report = queries.read(date, networks.countFor(date));
      SimpleMailMessage message = new SimpleMailMessage();
      message.setFrom(from);
      message.setTo(to);
      message.setSubject(UsageReportFormatter.subject(report));
      message.setText(UsageReportFormatter.body(report));
      mail.send(message);
      lastReported = date;
    } catch (RuntimeException e) {
      // Only the date and the exception's class: a message could carry an address or a password.
      log.warn(
          "Usage report for {} failed ({}), attempt {}",
          date,
          e.getClass().getSimpleName(),
          attempts);
      if (claimed) {
        release(date);
      }
    }
  }

  private void release(LocalDate date) {
    try {
      store.release(date);
    } catch (RuntimeException e) {
      log.warn("Usage report claim for {} not released ({})", date, e.getClass().getSimpleName());
    }
  }
}
