package com.parkinson.benjamin.geogames.loaders.features;

import java.util.List;
import java.util.Map;

/**
 * All Natural Earth features that share one Wikidata ID. Points are {lon, lat}.
 *
 * @param lines from LineString / MultiLineString features
 * @param polygons from Polygon / MultiPolygon features: each polygon is a list of rings, the first
 *     being the outer ring
 * @param translations from {@code name_de} and {@code name_fr}, null when it has neither
 */
public record NaturalEarthFeature(
    String qid,
    String name,
    String nameEn,
    List<List<double[]>> lines,
    List<List<List<double[]>>> polygons,
    Map<String, List<String>> translations) {

  public NaturalEarthFeature(
      String qid,
      String name,
      String nameEn,
      List<List<double[]>> lines,
      List<List<List<double[]>>> polygons) {
    this(qid, name, nameEn, lines, polygons, null);
  }
}
