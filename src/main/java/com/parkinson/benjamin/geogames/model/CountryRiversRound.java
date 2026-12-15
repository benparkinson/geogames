package com.parkinson.benjamin.geogames.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import java.util.List;
import java.util.Map;

/**
 * The data for one round of Waterways. The rivers and lakes are read from the country's file
 * when the round is built and are not cached.
 *
 * @param country the country's shape, from the shapes the app already holds
 * @param major MultiLineString: its most important rivers
 * @param minor MultiLineString: its other rivers
 * @param lakes MultiPolygon: its lakes, with no polygons when it has none
 * @param longestRiver the name of its longest named river, or null when it has none
 * @param majorNames the name of each line of {@code major}, null for an unnamed one
 * @param minorNames likewise for {@code minor}
 * @param lakeNames the name of each polygon of {@code lakes}, null for an unnamed one
 * @param nameTranslations the other-language names of the names above, by English name, null when
 *     none have any
 */
public record CountryRiversRound(
    GameType gameType,
    CountryShape country,
    GeoData major,
    GeoData minor,
    GeoData lakes,
    String longestRiver,
    List<String> majorNames,
    List<String> minorNames,
    List<String> lakeNames,
    @JsonInclude(JsonInclude.Include.NON_NULL)
        Map<String, Map<String, List<String>>> nameTranslations)
    implements GameData {

  public CountryRiversRound(
      GameType gameType,
      CountryShape country,
      GeoData major,
      GeoData minor,
      GeoData lakes,
      String longestRiver,
      List<String> majorNames,
      List<String> minorNames,
      List<String> lakeNames) {
    this(
        gameType,
        country,
        major,
        minor,
        lakes,
        longestRiver,
        majorNames,
        minorNames,
        lakeNames,
        null);
  }

  /** Shared with the country-shape games, so a mixed game never asks about one country twice. */
  @Override
  public String subjectId() {
    return SubjectIds.country(country.name());
  }
}
