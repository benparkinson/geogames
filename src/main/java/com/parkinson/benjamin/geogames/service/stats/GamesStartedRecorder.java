package com.parkinson.benjamin.geogames.service.stats;

import com.parkinson.benjamin.geogames.service.metrics.GameMetrics;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics.DropReason;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Counts each started game once its creation has committed, on the {@code statsExecutor} thread,
 * so the request never waits for, or fails because of, the statistics. A failure only drops the
 * count. Off when {@code geogames.stats.enabled} is false.
 */
@Component
@ConditionalOnProperty(name = "geogames.stats.enabled", havingValue = "true")
public class GamesStartedRecorder {

  private static final Logger log = LoggerFactory.getLogger(GamesStartedRecorder.class);

  private final GamesStartedStore store;

  private final GameMetrics metrics;

  public GamesStartedRecorder(GamesStartedStore store, GameMetrics metrics) {
    this.store = store;
    this.metrics = metrics;
  }

  @Async("statsExecutor")
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  public void record(GameStarted event) {
    try {
      store.increment(event.startedOn(), event.origin(), event.difficulty());
    } catch (Exception e) {
      log.warn("Dropped a games-started count: {}", e.toString());
      metrics.statsDropped(DropReason.ERROR);
    }
  }
}
