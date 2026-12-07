package com.parkinson.benjamin.geogames.controllers;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.parkinson.benjamin.geogames.api.GameCreationResponse;
import com.parkinson.benjamin.geogames.service.intro.IntroGameService;
import com.parkinson.benjamin.geogames.service.ratelimit.GameCreationGuard;
import com.parkinson.benjamin.geogames.service.ratelimit.TooManyGamesException;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(IntroGameController.class)
class IntroGameControllerTest {

  @Autowired private MockMvc mockMvc;

  @MockitoBean private IntroGameService introGameService;
  @MockitoBean private GameCreationGuard guard;

  @Test
  void anIntroGameReturnsItsId() throws Exception {
    UUID id = UUID.fromString("0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d");
    when(introGameService.createIntroGame()).thenReturn(new GameCreationResponse(id));

    mockMvc
        .perform(post("/api/intro-games"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(id.toString()));
  }

  @Test
  void aClientOverTheLimitGetsA429AndNoGameIsMade() throws Exception {
    doThrow(new TooManyGamesException(30)).when(guard).check(any());

    mockMvc
        .perform(post("/api/intro-games"))
        .andExpect(status().isTooManyRequests())
        .andExpect(header().string("Retry-After", "30"));

    verifyNoInteractions(introGameService);
  }
}
