package com.parkinson.benjamin.geogames.model;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.GameTypeFixtures;
import com.parkinson.benjamin.geogames.GameTypeFixtures.Fixture;
import com.parkinson.benjamin.geogames.model.GameType.Trait;
import java.util.Arrays;
import java.util.Set;
import org.junit.jupiter.api.Test;

class GameTypeTest {

  @Test
  void theTypesAreThoseOfTheSharedFixture() {
    assertThat(Arrays.stream(GameType.values()).map(GameType::name))
        .containsExactlyInAnyOrderElementsOf(
            GameTypeFixtures.all().stream().map(Fixture::type).toList());
  }

  @Test
  void everyTypeHasTheValuesOfTheSharedFixture() {
    for (Fixture fixture : GameTypeFixtures.all()) {
      GameType type = GameType.valueOf(fixture.type());
      assertThat(type.answerCount()).as(fixture.type()).isEqualTo(fixture.answerCount());
      assertThat(type.hintCount()).as(fixture.type()).isEqualTo(fixture.hintCount());
      assertThat(type.guessLimit()).as(fixture.type()).isEqualTo(fixture.guessLimit());
      assertThat(type.placeKind()).as(fixture.type()).isEqualTo(fixture.placeKind());
      assertThat(type.extraDifficult()).as(fixture.type()).isEqualTo(fixture.extraDifficult());
    }
  }

  /** A type whose frontend isn't written yet must be one the daily leaves out. */
  @Test
  void onlyNewTypesAreWaitingForTheirFrontend() {
    for (Fixture fixture : GameTypeFixtures.all()) {
      if (fixture.isFrontendPending()) {
        assertThat(GameType.valueOf(fixture.type()).isNew()).as(fixture.type()).isTrue();
      }
    }
  }

  @Test
  void theDailyUsesTheTypesThatAreNeitherExtraDifficultNorNew() {
    for (GameType type : GameType.values()) {
      assertThat(type.inDaily()).as(type.name()).isEqualTo(!type.extraDifficult() && !type.isNew());
    }
  }

  @Test
  void aNewOrExtraDifficultTypeIsKeptOutOfTheDaily() {
    assertThat(GameType.inDaily(Set.of())).isTrue();
    assertThat(GameType.inDaily(Set.of(Trait.NEW))).isFalse();
    assertThat(GameType.inDaily(Set.of(Trait.EXTRA_DIFFICULT))).isFalse();
  }

  /** So that a round's maximum score is the same everywhere. */
  @Test
  void everyTypeHasThreeHints() {
    for (GameType type : GameType.values()) {
      assertThat(type.hintCount()).as(type.name()).isEqualTo(3);
    }
  }

  @Test
  void everyTypeAllowsAtLeastOneWrongGuess() {
    for (GameType type : GameType.values()) {
      assertThat(type.guessLimit()).isGreaterThanOrEqualTo(1);
    }
  }

  @Test
  void randomIsARequestOnlyValueNotAGameType() {
    for (GameType type : GameType.values()) {
      assertThat(type.name()).isNotEqualTo("RANDOM");
    }
  }

  @Test
  void easyAddsThreeToTheGuessLimitOfEveryType() {
    for (GameType type : GameType.values()) {
      assertThat(type.guessLimit(Difficulty.EASY)).isEqualTo(type.guessLimit() + 3);
      assertThat(type.guessLimit(Difficulty.NORMAL)).isEqualTo(type.guessLimit());
      assertThat(type.guessLimit(Difficulty.HARD)).isEqualTo(type.guessLimit());
    }
  }

  @Test
  void everyTypeButTripointShowsItsContinentOnEasy() {
    for (GameType type : GameType.values()) {
      assertThat(type.showsContinentOnEasy()).as(type.name()).isEqualTo(type != GameType.TRIPOINT);
    }
  }
}
