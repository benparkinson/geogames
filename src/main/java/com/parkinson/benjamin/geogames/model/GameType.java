package com.parkinson.benjamin.geogames.model;

import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

/**
 * The kinds of game a round can be. Stored by name in the database and sent to the client as a
 * {@link GameTypeResponse}, so renaming a constant changes both.
 */
public enum GameType {
  TRIPOINT(3, 3, 5, PlaceKind.COUNTRIES, Trait.NO_EASY_CONTINENT),
  RIVERS_BY_SHAPE(1, 3, 5, PlaceKind.RIVERS, Trait.EXTRA_DIFFICULT, Trait.FIRST_HINT_IS_CONTINENT),
  RIVERS_BY_COUNTRIES(1, 2, 5, PlaceKind.RIVERS),
  COUNTRIES_BY_NEIGHBOURS(1, 3, 5, PlaceKind.COUNTRIES),
  COUNTRIES_BY_COASTLINE(1, 3, 5, PlaceKind.COUNTRIES),
  COUNTRIES_BY_LAND_BORDERS(1, 3, 5, PlaceKind.COUNTRIES),
  LAKES_BY_SHAPE(1, 3, 5, PlaceKind.LAKES, Trait.EXTRA_DIFFICULT, Trait.FIRST_HINT_IS_CONTINENT),
  BORDERS_BY_SHAPE(2, 3, 5, PlaceKind.COUNTRIES, Trait.EXTRA_DIFFICULT),
  MERGED_COUNTRIES(2, 3, 5, PlaceKind.COUNTRIES),
  COUNTRIES_BY_CITIES(1, 3, 5, PlaceKind.COUNTRIES),
  COUNTRIES_BY_RIVERS(1, 3, 5, PlaceKind.COUNTRIES),
  MERGED_COUNTRIES_TRIO(3, 3, 5, PlaceKind.COUNTRIES, Trait.EXTRA_DIFFICULT);

  /** What sets a type apart from the usual one. */
  enum Trait {
    /** In the home page's "Extra difficult" section, and never in the daily challenge. */
    EXTRA_DIFFICULT,
    /** The first hint is the continent, which an Easy game shows from the start. */
    FIRST_HINT_IS_CONTINENT,
    /** Easy shows no continent; the client gives another aid instead. */
    NO_EASY_CONTINENT,
    /** Its frontend may not be live yet, so it is kept out of the daily challenge. */
    NEW
  }

  /** The extra wrong guesses Easy allows on top of the Normal limit. */
  static final int EASY_EXTRA_GUESSES = 3;

  private final int answerCount;
  private final int hintCount;
  private final int guessLimit;
  private final PlaceKind placeKind;
  private final Set<Trait> traits;

  GameType(int answerCount, int hintCount, int guessLimit, PlaceKind placeKind, Trait... traits) {
    if (guessLimit < 1) {
      throw new IllegalArgumentException("guessLimit must be at least 1: " + guessLimit);
    }
    this.answerCount = answerCount;
    this.hintCount = hintCount;
    this.guessLimit = guessLimit;
    this.placeKind = placeKind;
    this.traits = EnumSet.noneOf(Trait.class);
    Collections.addAll(this.traits, traits);
  }

  /** How many things the player has to name to get a round of this type right. */
  public int answerCount() {
    return answerCount;
  }

  /**
   * How many hints the client offers for a round of this type at Normal difficulty. Each hint
   * used costs two points ({@code Scoring.HINT_COST}). A rule check must use {@link
   * #hintCount(Difficulty)} with the game's difficulty instead; this is for the Normal values (the
   * daily round picker and stats lookups).
   */
  public int hintCount() {
    return hintCount;
  }

  /**
   * How many wrong guesses a round of this type allows at Normal difficulty. The round is lost
   * ({@code AnswerState.OUT_OF_GUESSES}) when they are all used. A rule check must use {@link
   * #guessLimit(Difficulty)} with the game's difficulty instead.
   */
  public int guessLimit() {
    return guessLimit;
  }

  /** The hints a game of this difficulty offers: Easy drops a continent hint it already shows. */
  public int hintCount(Difficulty difficulty) {
    return difficulty == Difficulty.EASY && traits.contains(Trait.FIRST_HINT_IS_CONTINENT)
        ? hintCount - 1
        : hintCount;
  }

  /** Whether an Easy game of this type shows the round's continent from the start. */
  public boolean showsContinentOnEasy() {
    return !traits.contains(Trait.NO_EASY_CONTINENT);
  }

  /** The wrong guesses a game of this difficulty allows: Easy adds {@link #EASY_EXTRA_GUESSES}. */
  public int guessLimit(Difficulty difficulty) {
    return difficulty == Difficulty.EASY ? guessLimit + EASY_EXTRA_GUESSES : guessLimit;
  }

  /**
   * The wrong guesses a game of this difficulty allows for free, before any costs a point: Easy's
   * {@link #EASY_EXTRA_GUESSES}.
   */
  public static int freeWrongGuesses(Difficulty difficulty) {
    return difficulty == Difficulty.EASY ? EASY_EXTRA_GUESSES : 0;
  }

  /** Which list of names the player's guesses in a round of this type come from. */
  public PlaceKind placeKind() {
    return placeKind;
  }

  /**
   * The "Extra difficult" types. Keep in step with {@code extraDifficult: true} in the frontend game
   * modules ({@code client/src/test/game-types.json} is checked against both).
   */
  public boolean extraDifficult() {
    return traits.contains(Trait.EXTRA_DIFFICULT);
  }

  /** Whether the daily challenge may use this type: not if it is extra difficult or new. */
  public boolean inDaily() {
    return inDaily(traits);
  }

  static boolean inDaily(Set<Trait> traits) {
    return !traits.contains(Trait.EXTRA_DIFFICULT) && !traits.contains(Trait.NEW);
  }

  boolean isNew() {
    return traits.contains(Trait.NEW);
  }
}
