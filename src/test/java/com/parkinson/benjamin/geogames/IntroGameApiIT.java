package com.parkinson.benjamin.geogames;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.parkinson.benjamin.geogames.service.daily.PinnedRound;
import com.parkinson.benjamin.geogames.service.intro.IntroRounds;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class IntroGameApiIT {

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;

  private JsonNode json(MockHttpServletRequestBuilder request) throws Exception {
    return objectMapper.readTree(
        mockMvc
            .perform(request)
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString());
  }

  @Test
  void anIntroGameHasTheListedRoundsIsNormalAndOutOfAHundred() throws Exception {
    String id = json(post("/api/intro-games")).get("id").asString();

    for (int i = 0; i < IntroRounds.ROUNDS.size(); i++) {
      PinnedRound expected = IntroRounds.ROUNDS.get(i);
      JsonNode round = json(get("/api/games/%s/rounds/%d".formatted(id, i)));
      assertThat(round.get("gameType").get("name").asString())
          .isEqualTo(expected.gameType().name());
      assertThat(round.get("difficulty").asString()).isEqualTo("NORMAL");
      assertThat(round.get("gameResult").get("maxScore").asInt()).isEqualTo(100);
    }
  }

  @Test
  void anIntroGameCannotBeChallenged() throws Exception {
    String id = json(post("/api/intro-games")).get("id").asString();

    mockMvc
        .perform(post("/api/games/%s/challenges".formatted(id)))
        .andExpect(status().isBadRequest());
  }
}
