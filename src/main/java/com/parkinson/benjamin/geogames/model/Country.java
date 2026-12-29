package com.parkinson.benjamin.geogames.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import java.util.List;
import java.util.Map;

public record Country(
    String name,
    List<String> additionalNames,
    GeoData geoData,
    @JsonInclude(JsonInclude.Include.NON_NULL) Map<String, List<String>> translations) {

  public Country(String name, List<String> additionalNames, GeoData geoData) {
    this(name, additionalNames, geoData, null);
  }
}
