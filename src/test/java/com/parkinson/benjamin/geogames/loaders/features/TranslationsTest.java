package com.parkinson.benjamin.geogames.loaders.features;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class TranslationsTest {

  @Test
  void naturalEarthNamesBecomeOneEntryPerLanguage() {
    assertThat(Translations.fromNames("Rhein", " Rhin "))
        .containsExactly(Map.entry("de", List.of("Rhein")), Map.entry("fr", List.of("Rhin")));
  }

  @Test
  void blankOrMissingNamesGiveNoField() {
    assertThat(Translations.fromNames("", null)).isNull();
    assertThat(Translations.fromNames("Rhein", "")).containsOnlyKeys("de");
  }

  @Test
  void anOverrideReplacesTheSourceNames() {
    Map<String, List<String>> override = Map.of("de", List.of("Donau"));
    Map<String, List<String>> source = Map.of("de", List.of("Danubio"), "fr", List.of("Danube"));

    assertThat(Translations.choose("Danube", override, source)).isEqualTo(override);
  }

  @Test
  void aSourceNameSameAsTheEnglishNameIsLeftOut() {
    Map<String, List<String>> source = Map.of("de", List.of("Donau"), "fr", List.of("danube"));

    assertThat(Translations.choose("Danube", null, source)).containsOnlyKeys("de");
    assertThat(Translations.choose("Danube", null, Map.of("fr", List.of("Danube")))).isNull();
    assertThat(Translations.choose("Danube", null, null)).isNull();
  }
}
