package com.parkinson.benjamin.geogames.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import java.util.List;
import java.util.Map;

/**
 * A lake, as stored in {@code processed/lakes}. Rounds wrap it in a {@link LakeRound}.
 *
 * @param geoData a Feature with a Polygon (one polygon) or a MultiPolygon
 * @param countries the names of the countries on its shore, longest shoreline first, exactly as
 *     {@link Country#name()}
 * @param translations the name in other languages, as in {@link River}; null when none
 */
public record Lake(
    String id,
    String name,
    List<String> additionalNames,
    String continent,
    GeoData geoData,
    List<String> countries,
    @JsonInclude(JsonInclude.Include.NON_NULL) Map<String, List<String>> translations) {

  public Lake(
      String id,
      String name,
      List<String> additionalNames,
      String continent,
      GeoData geoData,
      List<String> countries) {
    this(id, name, additionalNames, continent, geoData, countries, null);
  }
}
