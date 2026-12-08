package com.parkinson.benjamin.geogames.helper;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.model.Bounds;
import com.parkinson.benjamin.geogames.model.Coordinate;
import com.parkinson.benjamin.geogames.model.CountryShape;
import com.parkinson.benjamin.geogames.model.CountryShape.Neighbour;
import java.util.List;
import java.util.function.Predicate;
import org.junit.jupiter.api.Test;

class CountryTrioEligibilityTest {

  private final Predicate<List<CountryShape>> eligible =
      CountryTrioEligibility.mergedCountriesTrio();

  private static CountryShape shape(String name, long areaKm2, Neighbour... neighbours) {
    return new CountryShape(
        name,
        List.of(),
        0,
        0,
        areaKm2,
        List.of(neighbours),
        new Bounds(0, 0, 1, 1),
        new Coordinate(0.5, 0.5),
        null,
        null,
        null);
  }

  private static Neighbour border(String name, double km) {
    return new Neighbour(name, km, true, List.of(0));
  }

  @Test
  void aChainOfTwoLongBordersIsEnough() {
    CountryShape a = shape("A", 1000, border("B", 100));
    CountryShape b = shape("B", 1000, border("A", 100), border("C", 100));
    CountryShape c = shape("C", 1000, border("B", 100));

    assertThat(eligible.test(List.of(a, b, c))).isTrue();
    assertThat(eligible.test(List.of(c, a, b))).isTrue();
  }

  @Test
  void aCountryHangingOnByAShortBorderIsNot() {
    CountryShape a = shape("A", 1000, border("B", 100));
    CountryShape b = shape("B", 1000, border("A", 100), border("C", 20));
    CountryShape c = shape("C", 1000, border("B", 20));

    assertThat(eligible.test(List.of(a, b, c))).isFalse();
  }

  @Test
  void theLargestMayBeAtMostEightTimesTheSmallest() {
    CountryShape a = shape("A", 1000, border("B", 100));
    CountryShape b = shape("B", 1000, border("A", 100), border("C", 100));

    assertThat(eligible.test(List.of(a, b, shape("C", 8000, border("B", 100))))).isTrue();
    assertThat(eligible.test(List.of(a, b, shape("C", 8001, border("B", 100))))).isFalse();
  }

  @Test
  void countsEveryPairThatPasses() {
    CountryShape a = shape("A", 1, border("B", 100), border("C", 100));
    CountryShape b = shape("B", 1, border("A", 100), border("C", 100));
    CountryShape c = shape("C", 1, border("A", 100), border("B", 100));

    assertThat(CountryTrioEligibility.linkCount(List.of(c, b, a), CountryPairEligibility.borders()))
        .isEqualTo(3);
  }
}
