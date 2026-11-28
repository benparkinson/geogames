package com.parkinson.benjamin.geogames.helper;

import com.parkinson.benjamin.geogames.model.Coordinate;
import com.parkinson.benjamin.geogames.model.TripointDefinition;
import java.util.List;
import java.util.Set;

/**
 * Which tripoints the game can ask about. Shared by the game and by {@code ProcessedDataIT}, so both
 * agree.
 */
public final class TripointEligibility {

  /**
   * A tripoint this close to one of other countries can't be told apart on the map, which shows only
   * relief. Kazungula's two are 0 km apart and Nakhchivan's 7.5 km; the next such pair is 30 km.
   */
  public static final double AMBIGUOUS_WITHIN_KM = 10.0;

  private static final double EARTH_RADIUS_KM = 6371.0088;

  private TripointEligibility() {}

  /** The definitions with no tripoint of other countries nearby, in the input order. */
  public static List<TripointDefinition> eligible(List<TripointDefinition> all) {
    return all.stream().filter(definition -> !isAmbiguous(definition, all)).toList();
  }

  private static boolean isAmbiguous(TripointDefinition definition, List<TripointDefinition> all) {
    Set<String> countries = Set.copyOf(definition.countryNames());
    return all.stream()
        .anyMatch(
            other ->
                !countries.equals(Set.copyOf(other.countryNames()))
                    && haversineKm(definition.coordinate(), other.coordinate())
                        <= AMBIGUOUS_WITHIN_KM);
  }

  private static double haversineKm(Coordinate from, Coordinate to) {
    double fromLatitude = Math.toRadians(from.latitude());
    double toLatitude = Math.toRadians(to.latitude());
    double sinLatitude = Math.sin((toLatitude - fromLatitude) / 2);
    double sinLongitude = Math.sin(Math.toRadians(to.longitude() - from.longitude()) / 2);
    double a =
        sinLatitude * sinLatitude
            + Math.cos(fromLatitude) * Math.cos(toLatitude) * sinLongitude * sinLongitude;
    return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
  }
}
