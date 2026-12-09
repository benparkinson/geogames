package com.parkinson.benjamin.geogames.service;

import com.parkinson.benjamin.geogames.dao.GameRepository;
import com.parkinson.benjamin.geogames.service.challenge.ChallengeStore;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics.DeletedKind;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deletes old games to keep the database small (and, on the default in-memory H2, the heap).
 *
 * <p>Production uses Neon's free plan, which sleeps after 5 minutes idle and allows 100
 * compute-hours a month. The web service is always up, so a job on a fixed hourly schedule would
 * keep waking the database whatever the traffic, for about 60 of those hours. So a tick every
 * {@code geogames.games.cleanup-check}, which never touches the database itself, runs the cleanup
 * only if an hour has passed since the last one and a game was requested in the last 4 minutes (the
 * database is still awake), or if a day has passed. It also runs at start-up. A quiet site costs
 * one run a day.
 *
 * <p>A flood of new games is a flood of requests, so the cleanup stays hourly through it: unplayed
 * games are gone within 3 hours, which keeps the creation rate limit well under the live-game cap.
 *
 * <p>The delete is a single statement and is safe to run from several instances at once.
 */
@Service
public class GameCleanupService {

  private static final Logger log = LoggerFactory.getLogger(GameCleanupService.class);

  /** At most this often while players are about. */
  private static final Duration BUSY_INTERVAL = Duration.ofHours(1);

  /** At least this often, even with nobody about. */
  private static final Duration QUIET_INTERVAL = Duration.ofHours(24);

  /** Just short of Neon's 5 idle minutes. */
  private static final Duration AWAKE_FOR = Duration.ofMinutes(4);

  private final GameRepository games;
  private final Duration maxAge;
  private final Duration unplayedMaxAge;
  private final ChallengeStore challenges;
  private final Duration challengeMaxAge;

  private final GameMetrics metrics;
  private final DatabaseActivity activity;
  private final Clock clock;
  private volatile Instant lastRun;

  public GameCleanupService(
      GameRepository games,
      ChallengeStore challenges,
      GameMetrics metrics,
      DatabaseActivity activity,
      Clock clock,
      @Value("${geogames.games.max-age:PT24H}") Duration maxAge,
      @Value("${geogames.games.unplayed-max-age:PT2H}") Duration unplayedMaxAge,
      @Value("${geogames.challenges.max-age:P7D}") Duration challengeMaxAge) {
    this.games = games;
    this.challenges = challenges;
    this.metrics = metrics;
    this.activity = activity;
    this.clock = clock;
    this.lastRun = clock.instant();
    this.maxAge = maxAge;
    this.unplayedMaxAge = unplayedMaxAge;
    this.challengeMaxAge = challengeMaxAge;
  }

  /** Games nobody answered a round of: a flood of these is how the live-game cap would fill. */
  public long deleteUnplayedGamesOlderThanMaxAge(Instant now) {
    long deleted = games.deleteUnplayedCreatedBefore(now.minus(unplayedMaxAge));
    metrics.deleted(DeletedKind.GAME, deleted);
    if (deleted > 0) {
      log.info("Deleted {} unplayed games older than {}", deleted, unplayedMaxAge);
    }
    return deleted;
  }

  @Transactional
  public long deleteGamesOlderThanMaxAge(Instant now) {
    long deleted = games.deleteCreatedBefore(now.minus(maxAge));
    metrics.deleted(DeletedKind.GAME, deleted);
    if (deleted > 0) {
      log.info("Deleted {} games older than {}", deleted, maxAge);
    }
    return deleted;
  }

  /** Challenges are dated, so one is deleted once the date it was last used is past the max age. */
  public int deleteChallengesOlderThanMaxAge(Instant now) {
    LocalDate cutoff = now.minus(challengeMaxAge).atZone(ZoneOffset.UTC).toLocalDate();
    int deleted = challenges.deleteUnusedBefore(cutoff);
    metrics.deleted(DeletedKind.CHALLENGE, deleted);
    if (deleted > 0) {
      log.info("Deleted {} challenges unused for {}", deleted, challengeMaxAge);
    }
    return deleted;
  }

  @Scheduled(fixedDelayString = "${geogames.games.cleanup-check:PT1M}")
  void cleanUpIfDue() {
    Instant now = clock.instant();
    Duration sinceLastRun = Duration.between(lastRun, now);
    boolean awake = Duration.between(activity.lastTouched(), now).compareTo(AWAKE_FOR) <= 0;
    if (sinceLastRun.compareTo(QUIET_INTERVAL) >= 0
        || (awake && sinceLastRun.compareTo(BUSY_INTERVAL) >= 0)) {
      deleteOldGames();
    }
  }

  /** A failure here must not stop the app from starting; the next due tick tries again. */
  @EventListener(ApplicationReadyEvent.class)
  void deleteOldGamesAtStartup() {
    try {
      deleteOldGames();
    } catch (RuntimeException e) {
      log.error("Could not delete old games at start-up", e);
    }
  }

  /**
   * The transaction comes from {@code GameRepository.deleteCreatedBefore}: the call to {@code
   * deleteGamesOlderThanMaxAge} on {@code this} does not go through the Spring proxy, so that
   * method's {@code @Transactional} does not apply here. {@code lastRun} is set first, so a failing
   * database is not retried every tick.
   */
  void deleteOldGames() {
    Instant now = clock.instant();
    lastRun = now;
    deleteUnplayedGamesOlderThanMaxAge(now);
    deleteGamesOlderThanMaxAge(now);
    deleteChallengesOlderThanMaxAge(now);
  }
}
