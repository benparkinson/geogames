package com.parkinson.benjamin.geogames.service.intro;

import com.parkinson.benjamin.geogames.api.GameCreationResponse;
import com.parkinson.benjamin.geogames.dao.GameEntity;
import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.service.GameService;
import org.springframework.stereotype.Service;

/** Makes the short game that shows a new player how to play. */
@Service
public class IntroGameService {

  private final GameService gameService;

  public IntroGameService(GameService gameService) {
    this.gameService = gameService;
  }

  /** Always Normal, so that what the tips say about scoring is true. */
  public GameCreationResponse createIntroGame() {
    return gameService.createGame(
        IntroRounds.ROUNDS, GameEntity.INTRO_GAME_MODE, Difficulty.NORMAL, null);
  }
}
