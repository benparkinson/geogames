package com.parkinson.benjamin.geogames.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.model.Difficulty;
import com.parkinson.benjamin.geogames.model.GameType;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class GameTypeResponseTest {

  @Test
  void describesEveryGameType() {
    for (GameType type : GameType.values()) {
      GameTypeResponse response = GameTypeResponse.from(type, Difficulty.NORMAL);

      assertThat(response.name()).isEqualTo(type.name());
      assertThat(response.answerCount()).isEqualTo(type.answerCount());
      assertThat(response.hintCount()).isEqualTo(type.hintCount());
      assertThat(response.guessLimit()).isEqualTo(type.guessLimit());
    }
  }

  @Test
  void everyTypeHasThreeHintsOnEveryDifficulty() {
    for (GameType type : GameType.values()) {
      for (Difficulty difficulty : Difficulty.values()) {
        assertThat(GameTypeResponse.from(type, difficulty).hintCount())
            .as("%s %s", type, difficulty)
            .isEqualTo(3);
      }
    }
  }

  @Test
  void serialisesToTheNameAndCountsObjectTheFrontendReads() {
    ObjectMapper objectMapper = JsonMapper.builder().build();

    assertThat(
            objectMapper.writeValueAsString(
                GameTypeResponse.from(GameType.TRIPOINT, Difficulty.NORMAL)))
        .isEqualTo("{\"name\":\"TRIPOINT\",\"answerCount\":3,\"hintCount\":3,\"guessLimit\":5}");
    assertThat(
            objectMapper.writeValueAsString(
                GameTypeResponse.from(GameType.RIVERS_BY_SHAPE, Difficulty.NORMAL)))
        .isEqualTo(
            "{\"name\":\"RIVERS_BY_SHAPE\",\"answerCount\":1,\"hintCount\":3,\"guessLimit\":5}");
  }
}
