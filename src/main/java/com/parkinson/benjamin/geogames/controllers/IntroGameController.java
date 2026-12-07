package com.parkinson.benjamin.geogames.controllers;

import com.parkinson.benjamin.geogames.api.GameCreationResponse;
import com.parkinson.benjamin.geogames.service.intro.IntroGameService;
import com.parkinson.benjamin.geogames.service.ratelimit.GameCreationGuard;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class IntroGameController {

  private final IntroGameService introGameService;

  private final GameCreationGuard guard;

  public IntroGameController(IntroGameService introGameService, GameCreationGuard guard) {
    this.introGameService = introGameService;
    this.guard = guard;
  }

  /** A new game from the intro's fixed rounds. */
  @PostMapping("/intro-games")
  public GameCreationResponse createIntroGame(HttpServletRequest request) {
    guard.check(request);
    return introGameService.createIntroGame();
  }
}
