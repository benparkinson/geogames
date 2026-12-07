package com.parkinson.benjamin.geogames.service.intro;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.parkinson.benjamin.geogames.api.GameCreationResponse;
import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.service.GameService;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class IntroGameServiceTest {

  @Test
  void theIntroGameIsANormalGameOfTheFixedRounds() {
    GameService games = mock(GameService.class);
    GameCreationResponse created = new GameCreationResponse(UUID.randomUUID());
    when(games.createGame(IntroRounds.ROUNDS, "INTRO", Difficulty.NORMAL, null))
        .thenReturn(created);

    assertThat(new IntroGameService(games).createIntroGame()).isEqualTo(created);
  }
}
