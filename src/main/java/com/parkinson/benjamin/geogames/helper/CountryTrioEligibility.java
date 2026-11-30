package com.parkinson.benjamin.geogames.helper;

import com.parkinson.benjamin.geogames.model.CountryShape;
import java.util.List;
import java.util.function.BiPredicate;
import java.util.function.Predicate;

/** Which three countries Merged Countries Trio can ask about. */
public final class CountryTrioEligibility {

  /**
   * The largest country may be at most this many times the area of the smallest, for the reason
   * Merged Countries has {@link CountryPairEligibility#MERGED_MAX_AREA_RATIO}: beyond it the small
   * one is a bump on the merged shape and can't be told apart from the others.
   */
  public static final double MAX_AREA_RATIO = CountryPairEligibility.MERGED_MAX_AREA_RATIO;

  private CountryTrioEligibility() {}

  /**
   * Three countries that make one shape: at least two of the three pairs border as Merged
   * Countries' pairs do (each a mainland neighbour of the other, at least 50 km of border), so the
   * shape is connected and none of the three hangs on by a stub, and their areas are similar.
   */
  public static Predicate<List<CountryShape>> mergedCountriesTrio() {
    return trio -> trio.size() == 3 && linkCount(trio, linked()) >= 2 && similarAreas(trio);
  }

  /** How many of the trio's three pairs pass the test, each tested in name order. */
  public static int linkCount(
      List<CountryShape> trio, BiPredicate<CountryShape, CountryShape> test) {
    int links = 0;
    for (int i = 0; i < trio.size(); i++) {
      for (int j = i + 1; j < trio.size(); j++) {
        CountryShape a = trio.get(i);
        CountryShape b = trio.get(j);
        boolean inOrder = a.name().compareTo(b.name()) < 0;
        if (inOrder ? test.test(a, b) : test.test(b, a)) {
          links++;
        }
      }
    }
    return links;
  }

  private static BiPredicate<CountryShape, CountryShape> linked() {
    return CountryPairEligibility.borders();
  }

  private static boolean similarAreas(List<CountryShape> trio) {
    long smallest = trio.stream().mapToLong(CountryShape::areaKm2).min().orElse(0);
    long largest = trio.stream().mapToLong(CountryShape::areaKm2).max().orElse(0);
    return smallest > 0 && largest <= MAX_AREA_RATIO * smallest;
  }
}
