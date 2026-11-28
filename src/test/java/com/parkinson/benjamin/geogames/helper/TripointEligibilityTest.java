package com.parkinson.benjamin.geogames.helper;

import static org.assertj.core.api.Assertions.assertThat;

import com.parkinson.benjamin.geogames.model.Coordinate;
import com.parkinson.benjamin.geogames.model.TripointDefinition;
import java.util.List;
import org.junit.jupiter.api.Test;

class TripointEligibilityTest {

  // On the equator, 0.01 degrees of longitude is about 1.1 km.
  private static TripointDefinition at(double longitude, String... countries) {
    return new TripointDefinition(new Coordinate(0, longitude), List.of(countries));
  }

  @Test
  void excludesBothTripointsOfDifferentCountriesAtTheSamePlace() {
    assertThat(TripointEligibility.eligible(List.of(at(0, "A", "B", "C"), at(0, "A", "C", "D"))))
        .isEmpty();
  }

  @Test
  void excludesAPairAboutSevenKilometresApart() {
    assertThat(
            TripointEligibility.eligible(List.of(at(0, "A", "B", "C"), at(0.063, "A", "C", "D"))))
        .isEmpty();
  }

  @Test
  void keepsAPairAboutThirtyKilometresApart() {
    List<TripointDefinition> pair = List.of(at(0, "A", "B", "C"), at(0.27, "A", "C", "D"));

    assertThat(TripointEligibility.eligible(pair)).isEqualTo(pair);
  }

  @Test
  void keepsNearbyTripointsOfTheSameCountries() {
    List<TripointDefinition> pair = List.of(at(0, "A", "B", "C"), at(0.009, "C", "A", "B"));

    assertThat(TripointEligibility.eligible(pair)).isEqualTo(pair);
  }

  @Test
  void keepsALoneTripoint() {
    List<TripointDefinition> lone = List.of(at(0, "A", "B", "C"));

    assertThat(TripointEligibility.eligible(lone)).isEqualTo(lone);
  }

  @Test
  void keepsTheInputOrder() {
    TripointDefinition east = at(20, "G", "H", "I");
    TripointDefinition west = at(-20, "A", "B", "C");
    TripointDefinition middle = at(0, "D", "E", "F");

    assertThat(
            TripointEligibility.eligible(
                List.of(east, at(5, "J", "K", "L"), at(5, "J", "K", "M"), west, middle)))
        .containsExactly(east, west, middle);
  }
}
