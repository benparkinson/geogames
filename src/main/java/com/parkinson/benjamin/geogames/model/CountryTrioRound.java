package com.parkinson.benjamin.geogames.model;

import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import java.util.List;

/**
 * The data for one round of Merged Countries Trio: three countries that make one connected shape,
 * the borders between them and the countries around them. It holds references to the cached
 * country shapes, so a round adds almost nothing to the heap.
 *
 * @param countries the three shapes, sorted by name
 * @param sharedBorders every line where two of the three meet, a MultiLineString
 * @param neighbours the mainland neighbours of any of the three except the trio itself, each once
 * @param focus the union of the three countries' focus boxes
 */
public record CountryTrioRound(
    GameType gameType,
    List<CountryShape> countries,
    GeoData sharedBorders,
    List<CountryOutline> neighbours,
    Bounds focus)
    implements GameData {

  public static final String PREFIX = "trio:";

  public CountryTrioRound {
    countries = List.copyOf(countries);
    neighbours = List.copyOf(neighbours);
  }

  @Override
  public String subjectId() {
    return subjectId(countries.stream().map(CountryShape::name).toList());
  }

  /** The names in any order give the same id. */
  public static String subjectId(List<String> names) {
    return PREFIX + String.join("|", names.stream().sorted().toList());
  }
}
