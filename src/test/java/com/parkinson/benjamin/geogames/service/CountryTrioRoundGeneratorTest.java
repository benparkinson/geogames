package com.parkinson.benjamin.geogames.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.parkinson.benjamin.geogames.helper.CountryTrioEligibility;
import com.parkinson.benjamin.geogames.model.Bounds;
import com.parkinson.benjamin.geogames.model.Coordinate;
import com.parkinson.benjamin.geogames.model.CountryOutline;
import com.parkinson.benjamin.geogames.model.CountryShape;
import com.parkinson.benjamin.geogames.model.CountryShape.Neighbour;
import com.parkinson.benjamin.geogames.model.CountryTrioRound;
import com.parkinson.benjamin.geogames.model.GameData;
import com.parkinson.benjamin.geogames.model.GameType;
import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import com.parkinson.benjamin.geogames.model.geojson.GeoGeometry;
import com.parkinson.benjamin.geogames.model.geojson.GeoProperties;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CountryTrioRoundGeneratorTest {

  /** One border per pair: its length, whether both sides are mainland, and its line. */
  private record Border(String a, String b, double km, boolean mainland, double at) {
    List<List<Double>> line() {
      return List.of(List.of(at, at), List.of(at + 1, at + 1));
    }
  }

  // A, B and C all border each other; C borders D, and B touches D for only 10 km. E is far
  // larger than the rest, and A meets F only overseas.
  private static final List<Border> BORDERS =
      List.of(
          new Border("A", "B", 100, true, 1),
          new Border("A", "C", 100, true, 3),
          new Border("B", "C", 100, true, 5),
          new Border("C", "D", 100, true, 7),
          new Border("A", "E", 100, true, 9),
          new Border("B", "D", 10, true, 11),
          new Border("A", "F", 100, false, 13));

  private static final Map<String, Long> AREAS =
      Map.of("A", 1000L, "B", 2000L, "C", 1500L, "D", 1000L, "E", 100_000L, "F", 1000L);

  private final CountryShapeService shapes = mock(CountryShapeService.class);
  private final CountryTrioRoundGenerator generator =
      new CountryTrioRoundGenerator(
          GameType.MERGED_COUNTRIES_TRIO, shapes, CountryTrioEligibility.mergedCountriesTrio());

  private static GeoData outline(String name) {
    return new GeoData("Feature", new GeoProperties(name), new GeoGeometry("Polygon", List.of()));
  }

  /** The nth line of the land borders is the border with the nth neighbour. */
  private static CountryShape shape(String name, int index) {
    List<Neighbour> neighbours = new ArrayList<>();
    List<Object> lines = new ArrayList<>();
    for (Border border : BORDERS) {
      String other =
          border.a().equals(name) ? border.b() : border.b().equals(name) ? border.a() : null;
      if (other != null) {
        neighbours.add(new Neighbour(other, border.km(), border.mainland(), List.of(lines.size())));
        lines.add(border.line());
      }
    }
    return new CountryShape(
        name,
        List.of(),
        100,
        100,
        AREAS.get(name),
        neighbours,
        new Bounds(index, index, index + 1, index + 1),
        new Coordinate(0.5, 0.5),
        outline(name),
        new GeoData(
            "Feature", new GeoProperties(name), new GeoGeometry("MultiLineString", List.of())),
        new GeoData("Feature", new GeoProperties(name), new GeoGeometry("MultiLineString", lines)));
  }

  @BeforeEach
  void setUp() {
    List<CountryShape> all = new ArrayList<>();
    for (String name : List.of("A", "B", "C", "D", "E", "F")) {
      all.add(shape(name, all.size()));
    }
    when(shapes.loadShapes()).thenReturn(all);
    for (CountryShape shape : all) {
      when(shapes.loadShape(shape.name())).thenReturn(shape);
      when(shapes.findShape(shape.name())).thenReturn(Optional.of(shape));
    }
  }

  private CountryTrioRound trio(String key) {
    return (CountryTrioRound) generator.rebuild(key);
  }

  @Test
  void listsTheConnectedTriosOfSimilarSize() {
    List<String> subjects =
        generator.generate(3, Set.of(), new Random(1)).stream().map(GameData::subjectId).toList();

    // Not A|B|E (E is too big), A|B|F (A meets F only overseas) or A|B|D (B and D share a stub).
    assertThat(subjects).containsExactlyInAnyOrder("trio:A|B|C", "trio:A|C|D", "trio:B|C|D");
    assertThatThrownBy(() -> generator.generate(4, Set.of(), new Random(1)))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void skipsExcludedTrios() {
    assertThat(generator.generate(2, Set.of("trio:A|B|C"), new Random(1)))
        .extracting(GameData::subjectId)
        .containsExactlyInAnyOrder("trio:A|C|D", "trio:B|C|D");
  }

  @Test
  void aRoundHasTheThreeCountriesInNameOrderAndTheCountriesAroundThem() {
    CountryTrioRound round = trio("trio:A|B|C");

    assertThat(round.gameType()).isSameAs(GameType.MERGED_COUNTRIES_TRIO);
    assertThat(round.countries()).extracting(CountryShape::name).containsExactly("A", "B", "C");
    // F is only an overseas neighbour.
    assertThat(round.neighbours()).extracting(CountryOutline::name).containsExactly("D", "E");
    assertThat(round.focus()).isEqualTo(new Bounds(0, 0, 3, 3));
  }

  @Test
  void theSharedBordersAreEveryMainlandBorderInsideTheTrio() {
    assertThat(trio("trio:A|B|C").sharedBorders().geometry().coordinates())
        .containsExactly(lineAt(1), lineAt(3), lineAt(5));
    // The short B–D border is inside the shape, so the hint shows it too.
    assertThat(trio("trio:B|C|D").sharedBorders().geometry().coordinates())
        .containsExactly(lineAt(5), lineAt(11), lineAt(7));
  }

  private static List<List<Double>> lineAt(double at) {
    return List.of(List.of(at, at), List.of(at + 1, at + 1));
  }

  @Test
  void rebuildsWhatItGenerates() {
    for (GameData round : generator.generate(3, Set.of(), new Random(1))) {
      assertThat(generator.rebuild(round.roundKey())).isEqualTo(round);
    }
  }

  @Test
  void rebuildsAConnectedTrioItWouldNotPick() {
    assertThat(trio("trio:A|B|E").countries()).extracting(CountryShape::name).hasSize(3);
  }

  @Test
  void rejectsKeysWithNoTrio() {
    for (String key :
        List.of(
            "pair:A|B",
            "trio:A|B",
            "trio:A|B|C|D",
            "trio:B|A|C",
            "trio:A|B|X",
            "trio:A|D|E",
            "trio:A|A|B")) {
      assertThatThrownBy(() -> generator.rebuild(key))
          .as(key)
          .isInstanceOf(RoundDataMissingException.class);
    }
  }

  @Test
  void theSubjectIdSortsTheNames() {
    assertThat(CountryTrioRound.subjectId(List.of("C", "A", "B"))).isEqualTo("trio:A|B|C");
  }
}
