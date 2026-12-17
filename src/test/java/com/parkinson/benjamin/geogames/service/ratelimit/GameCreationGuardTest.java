package com.parkinson.benjamin.geogames.service.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import com.parkinson.benjamin.geogames.dao.GameRepository;
import com.parkinson.benjamin.geogames.service.DatabaseActivity;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics.RejectReason;
import java.time.Clock;
import java.time.Duration;
import java.util.function.IntSupplier;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockHttpServletRequest;

class GameCreationGuardTest {

  private final GameRepository repository = mock(GameRepository.class);

  private final GameMetrics metrics = mock(GameMetrics.class);

  private final DatabaseActivity activity = mock(DatabaseActivity.class);

  private final DailyNetworks networks = mock(DailyNetworks.class);

  private GameCreationGuard guard(int perClient, int global, long maxLive) {
    return new GameCreationGuard(
        repository,
        Clock.systemUTC(),
        metrics,
        activity,
        networks,
        perClient,
        Duration.ofMinutes(10),
        100,
        1,
        global,
        maxLive);
  }

  private static MockHttpServletRequest from(String address) {
    MockHttpServletRequest request = new MockHttpServletRequest();
    request.addHeader("X-Forwarded-For", address);
    return request;
  }

  @Test
  void theGlobalRateRefusesWithTheCapacityException() {
    GameCreationGuard guard = guard(0, 1, 1000);
    guard.check(from("203.0.113.1"));

    assertThatThrownBy(() -> guard.check(from("203.0.113.2")))
        .isInstanceOf(GameCapacityException.class)
        .extracting(e -> ((GameCapacityException) e).retryAfterSeconds())
        .satisfies(s -> assertThat((Long) s).isBetween(1L, 60L));

    verify(metrics).gameRejected(RejectReason.GLOBAL_RATE);
    verify(metrics, times(2)).createRequested(any());
    verifyNoMoreInteractions(metrics);
  }

  @Test
  void theClientLimitComesBeforeTheGlobalRate() {
    GameCreationGuard guard = guard(1, 1, 1000);
    guard.check(from("203.0.113.1"));

    assertThatThrownBy(() -> guard.check(from("203.0.113.1")))
        .isInstanceOf(TooManyGamesException.class);
  }

  @Test
  void theLiveCapAppliesWhenTheGlobalRateIsOff() {
    when(repository.count()).thenReturn(5L);

    assertThatThrownBy(() -> guard(0, 0, 5).check(from("203.0.113.1")))
        .isInstanceOf(GameCapacityException.class);
  }

  @Test
  void anAllowedGameIsNotRejected() {
    guard(1, 0, 100).check(new MockHttpServletRequest());

    verify(metrics, never()).gameRejected(any());
  }

  @Test
  void everyRequestCountsForItsClientKindEvenWhenRefused() {
    GameCreationGuard guard = guard(1, 0, 100);
    guard.check(new MockHttpServletRequest());

    assertThatThrownBy(() -> guard.check(new MockHttpServletRequest()))
        .isInstanceOf(TooManyGamesException.class);

    verify(metrics, times(2)).createRequested(ClientKind.SCRIPT);
  }

  @Test
  void theActiveClientsGaugeFollowsTheLimiterWhenItIsOn() {
    GameCreationGuard guard = guard(5, 0, 100);
    ArgumentCaptor<IntSupplier> source = ArgumentCaptor.forClass(IntSupplier.class);
    verify(metrics).trackActiveClients(source.capture());
    assertThat(source.getValue().getAsInt()).isZero();

    guard.check(from("203.0.113.1"));

    assertThat(source.getValue().getAsInt()).isEqualTo(1);
  }

  @Test
  void theActiveClientsGaugeIsNotTrackedWhenTheLimiterIsOff() {
    guard(0, 0, 100);

    verify(metrics, never()).trackActiveClients(any());
  }

  @Test
  void aRateLimitedGameIsCounted() {
    GameCreationGuard guard = guard(1, 0, 100);
    guard.check(new MockHttpServletRequest());

    assertThatThrownBy(() -> guard.check(new MockHttpServletRequest()))
        .isInstanceOf(TooManyGamesException.class);

    verify(metrics).gameRejected(RejectReason.RATE_LIMITED);
    verify(metrics, times(2)).createRequested(any());
    verify(metrics).trackActiveClients(any());
    verifyNoMoreInteractions(metrics);
  }

  @Test
  void aGameRefusedForCapacityIsCounted() {
    when(repository.count()).thenReturn(100L);

    assertThatThrownBy(() -> guard(0, 0, 100).check(new MockHttpServletRequest()))
        .isInstanceOf(GameCapacityException.class);

    verify(metrics).gameRejected(RejectReason.CAPACITY);
    verify(metrics).createRequested(any());
    verifyNoMoreInteractions(metrics);
    // A full cap still brings on the cleanup that empties it.
    verify(activity).touch();
  }

  @Test
  void aRequestThatPassesEveryCheckIsCountedAsANetwork() {
    guard(0, 0, 1000).check(from("203.0.113.1"));

    verify(networks).record("203.0.113.1");
  }

  @Test
  void aRefusedRequestIsNotCounted() {
    GameCreationGuard guard = guard(0, 1, 1000);
    guard.check(from("203.0.113.1"));

    assertThatThrownBy(() -> guard.check(from("203.0.113.2")))
        .isInstanceOf(GameCapacityException.class);

    verify(networks, never()).record("203.0.113.2");
  }
}
