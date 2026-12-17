package com.parkinson.benjamin.geogames.service.ratelimit;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Counts how many different networks started a game in a UTC day, for the daily usage email.
 *
 * <p>Only a number leaves this class. It holds the first 8 bytes of SHA-256(salt + key) of each
 * {@link ClientAddress#key}, in memory, with a salt made at start-up and never saved, so the
 * addresses can't be read back. The set is cleared when the UTC day changes (yesterday's count is
 * kept until the next change) and capped, so a flood can't grow it.
 */
@Component
public class DailyNetworks {

  static final int CAP = 20_000;

  /**
   * One day's count. {@code capped}: at least this many. {@code countingSince}: set when the
   * instance started part-way through the day, so the count is for the rest of it only.
   */
  public record NetworkCount(int count, boolean capped, LocalTime countingSince) {}

  private final Clock clock;
  private final byte[] salt = new byte[16];
  private final Instant startedAt;

  private final Set<Long> seen = new HashSet<>();
  private LocalDate day;
  private boolean capped;
  private LocalTime since;

  private LocalDate previousDay;
  private NetworkCount previous;

  public DailyNetworks(Clock clock) {
    this.clock = clock;
    this.startedAt = clock.instant();
    new SecureRandom().nextBytes(salt);
    this.day = today();
    this.since =
        startedAt.atZone(ZoneOffset.UTC).toLocalTime().withMinute(0).withSecond(0).withNano(0);
  }

  /** Counts a client network that passed every check. */
  public synchronized void record(String key) {
    rollOver();
    if (seen.size() >= CAP) {
      capped = true;
      return;
    }
    seen.add(hash(key));
  }

  /** The count for a finished day, or empty when this instance wasn't running for any of it. */
  public synchronized Optional<NetworkCount> countFor(LocalDate date) {
    rollOver();
    if (date.equals(previousDay)) {
      return Optional.of(previous);
    }
    if (date.equals(day)) {
      return Optional.of(current());
    }
    return Optional.empty();
  }

  private NetworkCount current() {
    return new NetworkCount(seen.size(), capped, since);
  }

  private void rollOver() {
    LocalDate today = today();
    if (!today.equals(day)) {
      previousDay = day;
      previous = current();
      day = today;
      seen.clear();
      capped = false;
      // Started on an earlier day, so this one is counted from its first moment.
      since = null;
    }
  }

  private LocalDate today() {
    return clock.instant().atZone(ZoneOffset.UTC).toLocalDate();
  }

  private long hash(String key) {
    try {
      MessageDigest digest = MessageDigest.getInstance("SHA-256");
      digest.update(salt);
      digest.update(key.getBytes(StandardCharsets.UTF_8));
      return ByteBuffer.wrap(digest.digest()).getLong();
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
