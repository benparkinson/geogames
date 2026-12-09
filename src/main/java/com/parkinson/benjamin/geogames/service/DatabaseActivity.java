package com.parkinson.benjamin.geogames.service;

import java.time.Clock;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.stereotype.Component;

/**
 * When the database was last woken by a player, so that {@link GameCleanupService} can run while it
 * is already awake. Only a time held in memory: nothing about who asked.
 */
@Component
public class DatabaseActivity {

  private final Clock clock;
  private final AtomicReference<Instant> lastTouched = new AtomicReference<>(Instant.EPOCH);

  public DatabaseActivity(Clock clock) {
    this.clock = clock;
  }

  public void touch() {
    lastTouched.set(clock.instant());
  }

  /** The epoch until something touches the database. */
  public Instant lastTouched() {
    return lastTouched.get();
  }
}
