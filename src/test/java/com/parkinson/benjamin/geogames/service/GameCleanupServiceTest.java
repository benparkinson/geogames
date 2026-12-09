package com.parkinson.benjamin.geogames.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.parkinson.benjamin.geogames.dao.GameRepository;
import com.parkinson.benjamin.geogames.service.challenge.ChallengeStore;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics.DeletedKind;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;

class GameCleanupServiceTest {

  private final GameRepository repository = mock(GameRepository.class);
  private final ChallengeStore challenges = mock(ChallengeStore.class);
  private final GameMetrics metrics = mock(GameMetrics.class);
  private final MutableClock clock = new MutableClock();
  private final DatabaseActivity activity = new DatabaseActivity(clock);
  private final GameCleanupService service =
      new GameCleanupService(
          repository,
          challenges,
          metrics,
          activity,
          clock,
          Duration.ofHours(24),
          Duration.ofHours(2),
          Duration.ofDays(7));

  @Test
  void deletesChallengesUnusedSinceTheDateOfNowMinusTheirMaxAge() {
    Instant now = Instant.parse("2026-11-08T12:00:00Z");
    when(challenges.deleteUnusedBefore(LocalDate.parse("2026-11-01"))).thenReturn(2);

    assertThat(service.deleteChallengesOlderThanMaxAge(now)).isEqualTo(2);

    verify(challenges).deleteUnusedBefore(LocalDate.parse("2026-11-01"));
    verify(metrics).deleted(DeletedKind.CHALLENGE, 2);
  }

  @Test
  void deletesUnplayedGamesCreatedBeforeNowMinusTheirShorterMaxAge() {
    Instant now = Instant.parse("2026-11-08T12:00:00Z");
    when(repository.deleteUnplayedCreatedBefore(Instant.parse("2026-11-08T10:00:00Z")))
        .thenReturn(4);

    assertThat(service.deleteUnplayedGamesOlderThanMaxAge(now)).isEqualTo(4);

    verify(metrics).deleted(DeletedKind.GAME, 4);
  }

  @Test
  void deletesGamesCreatedBeforeNowMinusMaxAge() {
    Instant now = Instant.parse("2026-11-08T12:00:00Z");
    when(repository.deleteCreatedBefore(Instant.parse("2026-11-07T12:00:00Z"))).thenReturn(3);

    assertThat(service.deleteGamesOlderThanMaxAge(now)).isEqualTo(3);

    verify(repository).deleteCreatedBefore(Instant.parse("2026-11-07T12:00:00Z"));
    verify(metrics).deleted(DeletedKind.GAME, 3);
  }

  @Test
  void theTickWaitsAnHourEvenWhilePlayersAreAbout() {
    clock.advance(Duration.ofMinutes(59));
    activity.touch();

    service.cleanUpIfDue();

    verifyNoInteractions(repository, challenges);
  }

  @Test
  void theTickWaitsADayWhenNobodyHasAskedForAGameInTheLastFourMinutes() {
    activity.touch();
    clock.advance(Duration.ofHours(24).minusMinutes(1));

    service.cleanUpIfDue();

    verifyNoInteractions(repository, challenges);
  }

  @Test
  void theTickRunsAfterAnHourWhileTheDatabaseIsAwake() {
    clock.advance(Duration.ofMinutes(56));
    activity.touch();
    clock.advance(Duration.ofMinutes(4));

    service.cleanUpIfDue();

    verifyEveryDelete(1);
  }

  @Test
  void theTickRunsAfterADayWithNobodyAbout() {
    clock.advance(Duration.ofHours(24));

    service.cleanUpIfDue();

    verifyEveryDelete(1);
  }

  @Test
  void theHourIsCountedFromTheLastRun() {
    clock.advance(Duration.ofHours(24));
    service.cleanUpIfDue();
    clock.advance(Duration.ofMinutes(59));
    activity.touch();

    service.cleanUpIfDue();

    verifyEveryDelete(1);
  }

  @Test
  void theStartUpRunDeletesAtOnce() {
    service.deleteOldGamesAtStartup();

    verifyEveryDelete(1);
  }

  @Test
  void aFailureAtStartUpDoesNotStopTheApp() {
    when(repository.deleteUnplayedCreatedBefore(any())).thenThrow(new IllegalStateException());

    assertThatCode(service::deleteOldGamesAtStartup).doesNotThrowAnyException();
  }

  private void verifyEveryDelete(int count) {
    verify(repository, times(count)).deleteUnplayedCreatedBefore(any());
    verify(repository, times(count)).deleteCreatedBefore(any());
    verify(challenges, times(count)).deleteUnusedBefore(any());
  }

  @Test
  void theTickIsScheduledAndTheStartUpRunListensForReadiness() throws NoSuchMethodException {
    Scheduled scheduled =
        GameCleanupService.class.getDeclaredMethod("cleanUpIfDue").getAnnotation(Scheduled.class);
    EventListener listener =
        GameCleanupService.class
            .getDeclaredMethod("deleteOldGamesAtStartup")
            .getAnnotation(EventListener.class);

    assertThat(scheduled.fixedDelayString()).isEqualTo("${geogames.games.cleanup-check:PT1M}");
    assertThat(listener.value()).containsExactly(ApplicationReadyEvent.class);
  }

  @Test
  void returnsZeroWhenNothingIsOld() {
    assertThat(service.deleteGamesOlderThanMaxAge(Instant.now())).isZero();
  }

  private static final class MutableClock extends Clock {
    private Instant now = Instant.parse("2026-11-08T00:00:00Z");

    void advance(Duration d) {
      now = now.plus(d);
    }

    @Override
    public ZoneId getZone() {
      return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
      return this;
    }

    @Override
    public Instant instant() {
      return now;
    }
  }
}
