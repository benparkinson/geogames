package com.parkinson.benjamin.geogames.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import java.util.List;
import java.util.Map;

/**
 * A river, as stored in {@code processed/rivers}. Rounds wrap it in a {@link RiverRound}.
 *
 * @param source where the river starts
 * @param mouth where the river ends
 * @param countries the names of the countries it flows through, longest stretch first, exactly as
 *     {@link Country#name()}
 * @param translations the name in other languages ({@code {"de": ["Rhein"]}}, the first entry is
 *     the display name), null when there are none
 */
public record River(
    String id,
    String name,
    List<String> additionalNames,
    String continent,
    GeoData geoData,
    Coordinate source,
    Coordinate mouth,
    List<String> countries,
    @JsonInclude(JsonInclude.Include.NON_NULL) Map<String, List<String>> translations) {

  public River(
      String id,
      String name,
      List<String> additionalNames,
      String continent,
      GeoData geoData,
      Coordinate source,
      Coordinate mouth,
      List<String> countries) {
    this(id, name, additionalNames, continent, geoData, source, mouth, countries, null);
  }
}
