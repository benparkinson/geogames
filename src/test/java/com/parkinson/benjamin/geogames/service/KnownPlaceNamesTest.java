package com.parkinson.benjamin.geogames.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.parkinson.benjamin.geogames.model.LocatedPlaceName;
import com.parkinson.benjamin.geogames.model.PlaceKind;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class KnownPlaceNamesTest {

  private final KnownPlaceNames names = build();

  private static KnownPlaceNames build() {
    CountryNameService countries = mock(CountryNameService.class);
    when(countries.loadCountryNames())
        .thenReturn(
            List.of(
                new LocatedPlaceName("Congo", List.of("Republic of the Congo"), 0, 0),
                new LocatedPlaceName("Côte d'Ivoire", List.of("Ivory Coast"), 0, 0),
                // An alias that is another place's name must not win over that name.
                new LocatedPlaceName("Guinea", List.of("Congo"), 0, 0),
                new LocatedPlaceName("Chad", null, 0, 0),
                new LocatedPlaceName(
                    "Germany",
                    List.of(),
                    0,
                    0,
                    Map.of("de", List.of("Deutschland"), "fr", List.of("Allemagne"))),
                // A translation that is another place's name must not win over that name.
                new LocatedPlaceName("Tschad", List.of(), 0, 0, Map.of("fr", List.of("Chad")))));
    RiverLoaderService rivers = mock(RiverLoaderService.class);
    when(rivers.loadRiverNames())
        .thenReturn(
            List.of(
                new LocatedPlaceName("Nile", List.of(), 1.5, 2.5),
                new LocatedPlaceName(
                    "Rhine", List.of(), 1.5, 2.5, Map.of("fr", List.of("Rhin", "Le Rhin")))));
    LakeLoaderService lakes = mock(LakeLoaderService.class);
    when(lakes.loadLakeNames())
        .thenReturn(List.of(new LocatedPlaceName("Victoria", List.of(), 1.5, 2.5)));
    return new KnownPlaceNames(countries, rivers, lakes);
  }

  @Test
  void resolvesANameInAnyCaseAndSpelling() {
    assertThat(names.resolve(PlaceKind.COUNTRIES, "COTE D IVOIRE")).contains("Côte d'Ivoire");
  }

  @Test
  void findsACountrysCurrentNameFromAnOldName() {
    assertThat(names.currentCountryName("Ivory Coast")).contains("Côte d'Ivoire");
    assertThat(names.currentCountryName("Chad")).contains("Chad");
    assertThat(names.currentCountryName("Atlantis")).isEmpty();
  }

  @Test
  void bringsAStoredRoundKeyUpToDate() {
    assertThat(names.currentRoundKey("country:Ivory Coast")).isEqualTo("country:Côte d'Ivoire");
    assertThat(names.currentRoundKey("country:Atlantis")).isEqualTo("country:Atlantis");
    assertThat(names.currentRoundKey("river:Q1")).isEqualTo("river:Q1");
  }

  @Test
  void resolvesATranslationToTheEnglishName() {
    assertThat(names.resolve(PlaceKind.COUNTRIES, "Deutschland")).contains("Germany");
    assertThat(names.resolve(PlaceKind.COUNTRIES, "allemagne")).contains("Germany");
    assertThat(names.resolve(PlaceKind.RIVERS, "Rhin")).contains("Rhine");
    assertThat(names.resolve(PlaceKind.RIVERS, "Le Rhin")).contains("Rhine");
  }

  @Test
  void anEnglishNameWinsOverATranslation() {
    assertThat(names.resolve(PlaceKind.COUNTRIES, "Chad")).contains("Chad");
  }

  @Test
  void resolvesAnAliasToItsOwnSpelling() {
    assertThat(names.resolve(PlaceKind.COUNTRIES, "ivory coast")).contains("Ivory Coast");
  }

  @Test
  void aNameWinsOverAnotherPlacesAlias() {
    assertThat(names.resolve(PlaceKind.COUNTRIES, "congo")).contains("Congo");
  }

  @Test
  void aPlaceWithNoAliasesIsFound() {
    assertThat(names.resolve(PlaceKind.COUNTRIES, "Chad")).contains("Chad");
  }

  @Test
  void eachKindHasItsOwnList() {
    assertThat(names.resolve(PlaceKind.RIVERS, "nile")).contains("Nile");
    assertThat(names.resolve(PlaceKind.COUNTRIES, "nile")).isEmpty();
    assertThat(names.resolve(PlaceKind.LAKES, "Victoria")).contains("Victoria");
  }

  @Test
  void unknownBlankAndNullGuessesAreEmpty() {
    assertThat(names.resolve(PlaceKind.COUNTRIES, "Atlantis")).isEmpty();
    assertThat(names.resolve(PlaceKind.COUNTRIES, "  ")).isEmpty();
    assertThat(names.resolve(PlaceKind.COUNTRIES, null)).isEmpty();
  }
}
