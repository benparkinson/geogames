package com.parkinson.benjamin.geogames.loaders.lakes;

import com.parkinson.benjamin.geogames.loaders.features.AliasBuilder;
import java.util.List;
import java.util.Map;

/**
 * One hand-written entry of {@code geodata/lakes/overrides.json}, keyed by Wikidata QID. All fields
 * optional. {@code countries} replaces the located countries outright, and {@code translations} replaces the names Natural Earth has in other languages.
 */
public record LakeOverride(
    Boolean exclude,
    String name,
    String continent,
    List<String> aliases,
    List<String> addAliases,
    List<String> removeAliases,
    List<String> countries,
    Map<String, List<String>> translations)
    implements AliasBuilder.NamedOverride {

  public LakeOverride(
      Boolean exclude,
      String name,
      String continent,
      List<String> aliases,
      List<String> addAliases,
      List<String> removeAliases,
      List<String> countries) {
    this(exclude, name, continent, aliases, addAliases, removeAliases, countries, null);
  }
}
