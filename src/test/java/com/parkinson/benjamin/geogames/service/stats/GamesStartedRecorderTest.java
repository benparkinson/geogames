package com.parkinson.benjamin.geogames.service.stats;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameOrigin;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics;
import com.parkinson.benjamin.geogames.service.metrics.GameMetrics.DropReason;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class GamesStartedRecorderTest {

  private final GamesStartedStore store = mock(GamesStartedStore.class);
  private final GameMetrics metrics = mock(GameMetrics.class);
  private final GamesStartedRecorder recorder = new GamesStartedRecorder(store, metrics);
  private final GameStarted event =
      new GameStarted(LocalDate.of(2026, 12, 16), GameOrigin.DAILY, Difficulty.EASY);

  @Test
  void countsTheGame() {
    recorder.record(event);

    verify(store).increment(LocalDate.of(2026, 12, 16), GameOrigin.DAILY, Difficulty.EASY);
  }

  @Test
  void aFailureDropsTheCountAndIsCounted() {
    doThrow(new IllegalStateException("db down")).when(store).increment(any(), any(), any());

    recorder.record(event);

    verify(metrics).statsDropped(DropReason.ERROR);
  }
}
