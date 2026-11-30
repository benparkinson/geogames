package com.parkinson.benjamin.geogames;

import com.parkinson.benjamin.geogames.model.PlaceKind;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import tools.jackson.databind.ObjectMapper;

/**
 * Every game type and its Normal values, from {@code client/src/test/game-types.json}. The file is
 * shared with the frontend and browser tests, and restates the code on purpose.
 */
public final class GameTypeFixtures {

  private static final Path FILE = Path.of("client", "src", "test", "game-types.json");

  /**
   * @param record the simple name of the type's {@code GameData} class in {@code model}
   * @param frontendPending true for a type the frontend has no module for yet, so its tests and the
   *     browser tests skip the line; absent otherwise
   */
  public record Fixture(
      String type,
      String title,
      int answerCount,
      int hintCount,
      int guessLimit,
      PlaceKind placeKind,
      boolean extraDifficult,
      String record,
      Boolean frontendPending) {

    public boolean isFrontendPending() {
      return Boolean.TRUE.equals(frontendPending);
    }
  }

  private GameTypeFixtures() {}

  /** The fixtures in home page order. */
  public static List<Fixture> all() {
    return Arrays.asList(new ObjectMapper().readValue(FILE.toFile(), Fixture[].class));
  }
}
