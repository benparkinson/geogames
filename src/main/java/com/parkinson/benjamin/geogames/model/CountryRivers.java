package com.parkinson.benjamin.geogames.model;

import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import java.util.List;

/**
 * The rivers and lakes inside one country, from {@code processed/country-rivers/<country>.json}.
 * Unlike the country shapes this is never held in memory: it is read from its file each time a
 * round is built.
 *
 * @param major MultiLineString: the most important rivers, clipped at the country's borders
 * @param minor MultiLineString: the others
 * @param lakes MultiPolygon: the lakes on the country's shore (each whole, even if it is shared),
 *     no polygons when there are none
 * @param longestRiver the name of the longest named river in the country, or null
 * @param majorNames the river's name for each line of {@code major}, null for an unnamed one
 * @param minorNames likewise for {@code minor}
 * @param lakeNames the lake's name for each polygon of {@code lakes} (a lake of several polygons
 *     repeats it), null for an unnamed one
 */
public record CountryRivers(
    String name,
    GeoData major,
    GeoData minor,
    GeoData lakes,
    String longestRiver,
    List<String> majorNames,
    List<String> minorNames,
    List<String> lakeNames) {}
