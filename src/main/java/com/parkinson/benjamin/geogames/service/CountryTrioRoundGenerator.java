package com.parkinson.benjamin.geogames.service;

import com.parkinson.benjamin.geogames.helper.CountryPairEligibility;
import com.parkinson.benjamin.geogames.helper.CountryTrioEligibility;
import com.parkinson.benjamin.geogames.helper.RandomPicker;
import com.parkinson.benjamin.geogames.model.CountryOutline;
import com.parkinson.benjamin.geogames.model.CountryShape;
import com.parkinson.benjamin.geogames.model.CountryTrioRound;
import com.parkinson.benjamin.geogames.model.GameData;
import com.parkinson.benjamin.geogames.model.GameType;
import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import com.parkinson.benjamin.geogames.model.geojson.GeoGeometry;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;
import java.util.function.Predicate;

/**
 * Makes the rounds of Merged Countries Trio: three countries that make one shape. A connected trio
 * always has a country that borders the other two, so {@code generate} lists the trios from each
 * country and two of its neighbours; it builds nothing until a trio is picked, and a round holds
 * references to the cached shapes.
 */
public class CountryTrioRoundGenerator implements RoundGenerator {

  private static final Comparator<CountryShape> BY_NAME = Comparator.comparing(CountryShape::name);

  private final GameType gameType;
  private final CountryShapeService shapes;
  private final Predicate<List<CountryShape>> eligible;

  public CountryTrioRoundGenerator(
      GameType gameType, CountryShapeService shapes, Predicate<List<CountryShape>> eligible) {
    this.gameType = gameType;
    this.shapes = shapes;
    this.eligible = eligible;
  }

  @Override
  public GameType gameType() {
    return gameType;
  }

  @Override
  public List<GameData> generate(int count, Set<String> excludedSubjects, Random random) {
    Map<String, List<CountryShape>> candidates = new LinkedHashMap<>();
    for (CountryShape middle : shapes.loadShapes()) {
      List<CountryShape> around =
          middle.neighbours().stream()
              .map(n -> shapes.findShape(n.name()))
              .flatMap(Optional::stream)
              .toList();
      for (int i = 0; i < around.size(); i++) {
        for (int j = i + 1; j < around.size(); j++) {
          List<CountryShape> trio = sorted(List.of(middle, around.get(i), around.get(j)));
          String id = CountryTrioRound.subjectId(trio.stream().map(CountryShape::name).toList());
          if (!candidates.containsKey(id)
              && !excludedSubjects.contains(id)
              && distinct(trio)
              && eligible.test(trio)) {
            candidates.put(id, trio);
          }
        }
      }
    }
    return RandomPicker.pickDistinct(
            new ArrayList<>(candidates.values()), count, random, "country trios")
        .stream()
        .<GameData>map(this::toRound)
        .toList();
  }

  /** Doesn't check {@code eligible}: the round was eligible when the game was created. */
  @Override
  public GameData rebuild(String roundKey) {
    if (!roundKey.startsWith(CountryTrioRound.PREFIX)) {
      throw new RoundDataMissingException(gameType, roundKey);
    }
    String[] names = roundKey.substring(CountryTrioRound.PREFIX.length()).split("\\|", -1);
    if (names.length != 3) {
      throw new RoundDataMissingException(gameType, roundKey);
    }
    List<CountryShape> trio = new ArrayList<>();
    for (String name : names) {
      trio.add(
          shapes
              .findShape(name)
              .orElseThrow(() -> new RoundDataMissingException(gameType, roundKey)));
    }
    boolean inOrder =
        trio.get(0).name().compareTo(trio.get(1).name()) < 0
            && trio.get(1).name().compareTo(trio.get(2).name()) < 0;
    if (!inOrder
        || CountryTrioEligibility.linkCount(
                trio, (a, b) -> CountryPairEligibility.neighbour(a, b) != null)
            < 2) {
      throw new RoundDataMissingException(gameType, roundKey);
    }
    return toRound(trio);
  }

  private static List<CountryShape> sorted(List<CountryShape> trio) {
    return trio.stream().sorted(BY_NAME).toList();
  }

  private static boolean distinct(List<CountryShape> sortedTrio) {
    return !sortedTrio.get(0).name().equals(sortedTrio.get(1).name())
        && !sortedTrio.get(1).name().equals(sortedTrio.get(2).name());
  }

  /** {@code trio} is sorted by name. */
  private CountryTrioRound toRound(List<CountryShape> trio) {
    return new CountryTrioRound(
        gameType,
        trio,
        sharedBorders(trio),
        surroundings(trio),
        trio.get(0).focus().union(trio.get(1).focus()).union(trio.get(2).focus()));
  }

  /**
   * Every line where two of the three meet as mainland neighbours, copied out of the land borders
   * of the one that comes first by name. A border only through an overseas part is far from the
   * shape, so it is left out.
   */
  private static GeoData sharedBorders(List<CountryShape> trio) {
    List<Object> picked = new ArrayList<>();
    for (int i = 0; i < trio.size(); i++) {
      for (int j = i + 1; j < trio.size(); j++) {
        CountryShape first = trio.get(i);
        CountryShape.Neighbour there = CountryPairEligibility.neighbour(first, trio.get(j));
        CountryShape.Neighbour back = CountryPairEligibility.neighbour(trio.get(j), first);
        if (there != null && back != null && there.mainland() && back.mainland()) {
          List<?> lines = first.landBorders().geometry().coordinates();
          for (int index : there.lines()) {
            picked.add(lines.get(index));
          }
        }
      }
    }
    String name = String.join("|", trio.stream().map(CountryShape::name).toList());
    return GeoData.feature(name, new GeoGeometry("MultiLineString", picked));
  }

  /** The mainland neighbours of any of the three, except the trio, each once, in name order. */
  private List<CountryOutline> surroundings(List<CountryShape> trio) {
    Set<String> inTrio = Set.of(trio.get(0).name(), trio.get(1).name(), trio.get(2).name());
    Map<String, CountryOutline> byName = new TreeMap<>();
    for (CountryShape country : trio) {
      for (CountryShape.Neighbour n : country.neighbours()) {
        if (n.mainland() && !inTrio.contains(n.name()) && !byName.containsKey(n.name())) {
          byName.put(n.name(), new CountryOutline(n.name(), shapes.loadShape(n.name()).outline()));
        }
      }
    }
    return List.copyOf(byName.values());
  }
}
