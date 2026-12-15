package com.parkinson.benjamin.geogames.loaders.features;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Place-name translations as the data files hold them: {@code {"de": ["Rhein"], "fr": ["Rhin"]}},
 * where the first entry is the display name and the rest are aliases. Null stands for none.
 */
public final class Translations {

  /** The languages besides English, in the order the files list them. */
  public static final List<String> LANGUAGES = List.of("de", "fr");

  private Translations() {}

  /** The translations a Natural Earth feature carries ({@code name_de}, {@code name_fr}). */
  public static Map<String, List<String>> fromNames(String de, String fr) {
    Map<String, List<String>> result = new LinkedHashMap<>();
    if (de != null && !de.isBlank()) {
      result.put("de", List.of(de.strip()));
    }
    if (fr != null && !fr.isBlank()) {
      result.put("fr", List.of(fr.strip()));
    }
    return result.isEmpty() ? null : result;
  }

  /**
   * The translations to write for a place called {@code name}: an override's replace the source's;
   * a language whose first name is the English name is left out (English is shown anyway); null
   * when nothing is left.
   */
  public static Map<String, List<String>> choose(
      String name, Map<String, List<String>> override, Map<String, List<String>> source) {
    Map<String, List<String>> chosen = override != null ? override : source;
    if (chosen == null) {
      return null;
    }
    Map<String, List<String>> result = new LinkedHashMap<>();
    chosen.forEach(
        (language, names) -> {
          if (names != null
              && !names.isEmpty()
              && !(override == null && names.getFirst().equalsIgnoreCase(name))) {
            result.put(language, names);
          }
        });
    return result.isEmpty() ? null : result;
  }
}
