package com.parkinson.benjamin.geogames;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameType;
import com.parkinson.benjamin.geogames.service.GameService;
import com.parkinson.benjamin.geogames.service.daily.PinnedRound;
import com.parkinson.benjamin.geogames.service.stats.GamesStartedRecorder;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;

@SpringBootTest(properties = "geogames.stats.enabled=false")
class GamesStartedDisabledIT {

  @Autowired private GameService games;
  @Autowired private ApplicationContext context;

  @Test
  void thereIsNoRecorderAndStartingAGameStillWorks() {
    assertThat(context.getBeanNamesForType(GamesStartedRecorder.class)).isEmpty();

    var response =
        games.createGame(
            List.of(new PinnedRound(GameType.TRIPOINT, "tripoint:games-started-off")),
            "TRIPOINT",
            Difficulty.NORMAL,
            null);

    assertThat(response.id()).isNotNull();
  }
}
