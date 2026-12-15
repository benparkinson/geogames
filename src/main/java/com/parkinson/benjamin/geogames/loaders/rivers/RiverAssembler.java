package com.parkinson.benjamin.geogames.loaders.rivers;

import com.parkinson.benjamin.geogames.loaders.features.AliasBuilder;
import com.parkinson.benjamin.geogames.loaders.features.ContinentResolver;
import com.parkinson.benjamin.geogames.loaders.features.NaturalEarthFeature;
import com.parkinson.benjamin.geogames.loaders.features.Translations;
import com.parkinson.benjamin.geogames.loaders.features.WikidataEntry;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Combines Natural Earth, Wikidata and the overrides into candidate rivers. Reads no files. All
 * geometry comes from Natural Earth: an override corrects a river but can't supply its lines.
 */
public class RiverAssembler {

  static final double MIN_RIVER_KM = 200;

  /** The candidates, plus how many rivers were dropped for each reason. */
  public record Assembly(List<RiverCandidate> candidates, Map<String, Integer> dropped) {}

  public Assembly assemble(
      Map<String, NaturalEarthFeature> groups,
      Map<String, WikidataEntry> wikidata,
      Map<String, RiverOverride> overrides) {
    Map<String, Integer> dropped = new LinkedHashMap<>();

    Set<String> qids = new LinkedHashSet<>();
    for (String qid : groups.keySet()) {
      RiverOverride override = overrides.get(qid);
      if (override != null && override.isExcluded()) {
        drop(dropped, "excluded by override");
      } else if (wikidata.containsKey(qid)) {
        qids.add(qid);
      } else if (override == null) {
        drop(dropped, "no Wikidata entry");
      } else {
        qids.add(qid);
      }
    }
    overrides.forEach(
        (qid, override) -> {
          if (!override.isExcluded()) {
            qids.add(qid);
          }
        });

    List<RiverCandidate> candidates = new ArrayList<>();
    for (String qid : qids) {
      RiverOverride override = overrides.get(qid);
      WikidataEntry entry = wikidata.get(qid);
      NaturalEarthFeature group = groups.get(qid);
      boolean fromOverride = override != null;

      if (group == null) {
        // An override for a river Natural Earth doesn't have: there is nothing to draw.
        drop(dropped, "no geometry");
        continue;
      }
      List<List<double[]>> raw = group.lines();
      if (fromOverride && Boolean.TRUE.equals(override.mainPieceOnly())) {
        raw = RiverGeometry.mainPiece(raw);
      }
      List<List<double[]>> lines = RiverGeometry.simplify(raw);
      if (lines.isEmpty()) {
        drop(dropped, "no geometry");
        continue;
      }
      double km = RiverGeometry.lengthKm(lines);
      if (!fromOverride && km < MIN_RIVER_KM) {
        drop(dropped, "shorter than " + (int) MIN_RIVER_KM + " km");
        continue;
      }

      String name = name(override, entry, group);
      if (name == null) {
        drop(dropped, "no name");
        continue;
      }

      String continent =
          ContinentResolver.resolve(
                  override == null ? null : override.continent(),
                  entry == null ? List.of() : entry.continents(),
                  entry == null ? List.of() : entry.countryContinents())
              .orElse(null);
      if (continent == null && fromOverride) {
        drop(dropped, "override river with no continent");
        continue;
      }

      List<String> aliases =
          AliasBuilder.build(
              name,
              entry == null ? List.of() : entry.aliases(),
              group.name(),
              group.nameEn(),
              override,
              RiverAssembler::riverVariants);
      candidates.add(
          new RiverCandidate(
              qid,
              name,
              aliases,
              continent,
              entry == null ? 0 : entry.sitelinks(),
              fromOverride,
              lines,
              km,
              Translations.choose(
                  name, override == null ? null : override.translations(), group.translations())));
    }
    return new Assembly(candidates, dropped);
  }

  /** "Murray River" is also accepted as "Murray", and "Danube" as "Danube River". */
  public static List<String> riverVariants(String name) {
    if (name.endsWith(" River")) {
      return List.of(name.substring(0, name.length() - " River".length()));
    }
    return List.of(name.contains("River") ? name : name + " River");
  }

  private static String name(
      RiverOverride override, WikidataEntry entry, NaturalEarthFeature group) {
    String[] options = {
      override == null ? null : override.name(),
      entry == null ? null : entry.label(),
      group.nameEn(),
      group.name()
    };
    for (String option : options) {
      if (option != null && !option.isBlank()) {
        return option;
      }
    }
    return null;
  }

  private static void drop(Map<String, Integer> dropped, String reason) {
    dropped.merge(reason, 1, Integer::sum);
  }
}
