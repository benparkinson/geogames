package com.parkinson.benjamin.geogames.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import java.util.Map;

/**
 * @param translations the name in other languages ({@code {"de": ["Rhein"]}}, the first entry is
 *     the display name, the rest are aliases), null when there are none
 */
public record PlaceName(
    String name,
    List<String> additionalNames,
    @JsonInclude(JsonInclude.Include.NON_NULL) Map<String, List<String>> translations) {

  public PlaceName(String name, List<String> additionalNames) {
    this(name, additionalNames, null);
  }

  /** A name with its aliases, where a missing list (a file without aliases) means none. */
  public static PlaceName of(String name, List<String> additionalNames) {
    return new PlaceName(name, additionalNames == null ? List.of() : additionalNames, null);
  }
}
