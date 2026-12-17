package com.parkinson.benjamin.geogames.service.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.MutableClock;
import com.parkinson.benjamin.geogames.service.ratelimit.DailyNetworks.NetworkCount;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class DailyNetworksTest {

  private static final LocalDate DAY = LocalDate.of(2026, 12, 16);

  private final MutableClock clock = new MutableClock(Instant.parse("2026-12-16T09:30:00Z"));
  private final DailyNetworks networks = new DailyNetworks(clock);

  private void nextDay() {
    clock.set(Instant.parse("2026-12-17T00:20:00Z"));
  }

  private static String key(String forwardedFor) {
    MockHttpServletRequest request = new MockHttpServletRequest();
    request.addHeader("X-Forwarded-For", forwardedFor);
    return ClientAddress.key(request, 1);
  }

  @Test
  void theSameKeyTwiceCountsOnce() {
    networks.record("203.0.113.1");
    networks.record("203.0.113.1");
    networks.record("203.0.113.2");
    nextDay();

    assertThat(networks.countFor(DAY).orElseThrow().count()).isEqualTo(2);
  }

  @Test
  void twoAddressesInOneIpv6SlashSixtyFourCountOnce() {
    networks.record(key("2001:db8:1:2:aaaa::1"));
    networks.record(key("2001:db8:1:2:bbbb::2"));
    networks.record(key("2001:db8:1:3::1"));
    nextDay();

    assertThat(networks.countFor(DAY).orElseThrow().count()).isEqualTo(2);
  }

  @Test
  void theCountRollsOverAtUtcMidnightAndTheNewDayStartsEmpty() {
    networks.record("203.0.113.1");
    clock.set(Instant.parse("2026-12-16T23:59:59Z"));
    networks.record("203.0.113.2");
    clock.set(Instant.parse("2026-12-17T00:00:00Z"));
    networks.record("203.0.113.1");

    assertThat(networks.countFor(DAY).orElseThrow().count()).isEqualTo(2);
    assertThat(networks.countFor(DAY.plusDays(1)).orElseThrow().count()).isEqualTo(1);
  }

  @Test
  void aCountIsCappedAndSaysSo() {
    for (int i = 0; i < DailyNetworks.CAP + 5; i++) {
      networks.record("key-" + i);
    }
    nextDay();

    NetworkCount count = networks.countFor(DAY).orElseThrow();
    assertThat(count.count()).isEqualTo(DailyNetworks.CAP);
    assertThat(count.capped()).isTrue();
  }

  @Test
  void aDayTheInstanceStartedPartWayThroughSaysFromWhichHour() {
    networks.record("203.0.113.1");
    nextDay();

    assertThat(networks.countFor(DAY).orElseThrow().countingSince()).isEqualTo(LocalTime.of(9, 0));
  }

  @Test
  void aDayCountedFromMidnightHasNoStartTime() {
    clock.advance(Duration.ofHours(20));
    networks.record("203.0.113.1");
    clock.advance(Duration.ofDays(1));

    assertThat(networks.countFor(DAY.plusDays(1)).orElseThrow().countingSince()).isNull();
  }

  @Test
  void aDayTheInstanceDidNotSeeHasNoCount() {
    nextDay();

    assertThat(networks.countFor(DAY.minusDays(3))).isEmpty();
  }
}
