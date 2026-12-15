package com.parkinson.benjamin.geogames.loaders.countries;

import com.parkinson.benjamin.geogames.helper.GeoJson;
import com.parkinson.benjamin.geogames.helper.PlaceNames;
import com.parkinson.benjamin.geogames.loaders.features.Translations;
import com.parkinson.benjamin.geogames.model.Country;
import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import com.parkinson.benjamin.geogames.model.geojson.GeoProperties;
import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Reads the raw Natural Earth export plus the hand-written name files into {@link Country} objects.
 * Features named in the exclusion file (non-country features such as bases and reefs) are skipped.
 * The official names file replaces a feature's outdated or badly spelled name, and the old name
 * stays accepted as an alias. The alias and translation files are keyed by the name a country ends
 * up with.
 */
public class RawCountryReader {

  private final ObjectMapper objectMapper = GeoJson.lenientReader();

  /**
   * @throws IllegalArgumentException if an excluded or renamed name matches no feature in the
   *     source, or the aliases are for a country that doesn't exist
   */
  public List<Country> readCountries(
      Path countriesGeoJson,
      Path officialNamesJson,
      Path additionalNamesJson,
      Path excludedNamesJson)
      throws IOException {
    return readCountries(
        countriesGeoJson, officialNamesJson, additionalNamesJson, excludedNamesJson, null);
  }

  /**
   * As above, and when {@code translationsJson} is not null, each country gets its translations
   * from it, keyed by the name the country ends up with.
   *
   * @throws IllegalArgumentException if a translation is for a country that doesn't exist, or a
   *     country has no German or no French name
   */
  public List<Country> readCountries(
      Path countriesGeoJson,
      Path officialNamesJson,
      Path additionalNamesJson,
      Path excludedNamesJson,
      Path translationsJson)
      throws IOException {
    GeoData[] countryGeoData = objectMapper.readValue(countriesGeoJson.toFile(), GeoData[].class);
    Map<String, String> officialNames =
        objectMapper.readValue(
            officialNamesJson.toFile(), new TypeReference<Map<String, String>>() {});
    Map<String, List<String>> additionalNamesByCountryName =
        objectMapper.readValue(
            additionalNamesJson.toFile(), new TypeReference<Map<String, List<String>>>() {});
    Set<String> excludedNames =
        new LinkedHashSet<>(
            Arrays.asList(objectMapper.readValue(excludedNamesJson.toFile(), String[].class)));

    Map<String, Map<String, List<String>>> translations =
        translationsJson == null
            ? null
            : objectMapper.readValue(
                translationsJson.toFile(),
                new TypeReference<Map<String, Map<String, List<String>>>>() {});

    Set<String> sourceNames =
        Arrays.stream(countryGeoData)
            .map(geoData -> geoData.properties().name())
            .collect(Collectors.toSet());
    requireAllIn(sourceNames, excludedNames, "Excluded names", countriesGeoJson);
    requireAllIn(sourceNames, officialNames.keySet(), "Renamed names", countriesGeoJson);

    List<Country> countries =
        Arrays.stream(countryGeoData)
            .filter(geoData -> !excludedNames.contains(geoData.properties().name()))
            .map(
                geoData ->
                    toCountry(geoData, officialNames, additionalNamesByCountryName, translations))
            .toList();

    requireAllIn(
        countries.stream().map(Country::name).collect(Collectors.toSet()),
        additionalNamesByCountryName.keySet(),
        "Alias keys",
        countriesGeoJson);
    if (translations != null) {
      Set<String> names = countries.stream().map(Country::name).collect(Collectors.toSet());
      requireAllIn(names, translations.keySet(), "Translation keys", countriesGeoJson);
      Set<String> missing = new LinkedHashSet<>();
      for (Country country : countries) {
        Map<String, List<String>> own = country.translations();
        for (String language : Translations.LANGUAGES) {
          if (own == null || own.get(language) == null || own.get(language).isEmpty()) {
            missing.add(country.name() + " (" + language + ")");
          }
        }
      }
      if (!missing.isEmpty()) {
        throw new IllegalArgumentException(
            "Countries with no translation in " + translationsJson + ": " + missing);
      }
    }
    return countries;
  }

  private static Country toCountry(
      GeoData geoData,
      Map<String, String> officialNames,
      Map<String, List<String>> additionalNamesByCountryName,
      Map<String, Map<String, List<String>>> translations) {
    String sourceName = geoData.properties().name();
    String name = officialNames.getOrDefault(sourceName, sourceName);
    List<String> aliases = new ArrayList<>();
    if (!PlaceNames.normalise(sourceName).equals(PlaceNames.normalise(name))) {
      aliases.add(sourceName);
    }
    aliases.addAll(additionalNamesByCountryName.getOrDefault(name, List.of()));
    GeoData renamed = new GeoData(geoData.type(), new GeoProperties(name), geoData.geometry());
    return new Country(
        name, aliases, renamed, translations == null ? null : translations.get(name));
  }

  private static void requireAllIn(
      Set<String> known, Set<String> names, String description, Path source) {
    Set<String> unmatched = new LinkedHashSet<>(names);
    unmatched.removeAll(known);
    if (!unmatched.isEmpty()) {
      throw new IllegalArgumentException(
          description + " match no feature in " + source + ": " + unmatched);
    }
  }
}
