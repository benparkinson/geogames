package com.parkinson.benjamin.geogames.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import java.util.Map;

/**
 * A country, river or lake for autocomplete and distance clues.
 *
 * @param lat latitude of the place's position. A country or lake: the area-weighted centroid of the
 *     outer ring of its largest polygon part (so France is in Europe, not pulled towards French
 *     Guiana). A river: its vertex nearest to its length-weighted centroid.
 * @param lon longitude of the same position
 * @param translations the name in other languages ({@code {"de": ["Rhein"]}}, the first entry is
 *     the display name, the rest are aliases), null when there are none
 */
public record LocatedPlaceName(
    String name,
    List<String> additionalNames,
    double lat,
    double lon,
    @JsonInclude(JsonInclude.Include.NON_NULL) Map<String, List<String>> translations) {

  public LocatedPlaceName(String name, List<String> additionalNames, double lat, double lon) {
    this(name, additionalNames, lat, lon, null);
  }

  public static LocatedPlaceName of(
      String name,
      List<String> additionalNames,
      double lat,
      double lon,
      Map<String, List<String>> translations) {
    return new LocatedPlaceName(
        name, additionalNames == null ? List.of() : additionalNames, lat, lon, translations);
  }

  /** Like the constructor, but a null list of aliases becomes empty. */
  public static LocatedPlaceName of(
      String name, List<String> additionalNames, double lat, double lon) {
    return of(name, additionalNames, lat, lon, null);
  }
}
