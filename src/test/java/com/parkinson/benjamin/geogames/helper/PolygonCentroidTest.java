package com.parkinson.benjamin.geogames.helper;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import com.parkinson.benjamin.geogames.model.geojson.GeoGeometry;
import java.util.List;
import org.junit.jupiter.api.Test;

class PolygonCentroidTest {

  private static List<List<Number>> square(double west, double south, double size) {
    return List.of(
        List.of(west, south),
        List.of(west + size, south),
        List.of(west + size, south + size),
        List.of(west, south + size),
        List.of(west, south));
  }

  private static GeoData polygon(List<List<Number>> ring) {
    return new GeoData("Feature", null, new GeoGeometry("Polygon", List.of(ring)));
  }

  @Test
  void aUnitSquareGivesItsCentre() {
    double[] position = PolygonCentroid.of(polygon(square(10, 20, 2)));

    assertEquals(21.0, position[0], 0.001);
    assertEquals(11.0, position[1], 0.001);
  }

  @Test
  void theLargestPartOfAMultiPolygonWins() {
    GeoData multi =
        new GeoData(
            "Feature",
            null,
            new GeoGeometry(
                "MultiPolygon", List.of(List.of(square(-55, 4, 1)), List.of(square(0, 40, 8)))));

    double[] position = PolygonCentroid.of(multi);

    assertEquals(44.0, position[0], 0.001);
    assertEquals(4.0, position[1], 0.001);
  }

  @Test
  void aRingWithNoAreaGivesTheAverageOfItsPoints() {
    double[] position =
        PolygonCentroid.of(polygon(List.of(List.of(0, 0), List.of(2, 2), List.of(4, 4))));

    assertEquals(2.0, position[0], 0.001);
    assertEquals(2.0, position[1], 0.001);
  }

  @Test
  void emptyPolygonsAreSkippedAndAnOutlineWithNoneIsRejected() {
    GeoData withEmpty =
        new GeoData(
            "Feature",
            null,
            new GeoGeometry("MultiPolygon", List.of(List.of(), List.of(square(0, 0, 2)))));
    GeoData onlyEmpty =
        new GeoData("Feature", null, new GeoGeometry("MultiPolygon", List.of(List.of())));

    assertEquals(1.0, PolygonCentroid.of(withEmpty)[0], 0.001);
    assertThrows(IllegalArgumentException.class, () -> PolygonCentroid.of(onlyEmpty));
  }

  @Test
  void ringDirectionDoesNotMatter() {
    List<List<Number>> anticlockwise = square(0, 0, 4);
    List<List<Number>> clockwise = anticlockwise.reversed();

    assertEquals(
        PolygonCentroid.of(polygon(anticlockwise))[0], PolygonCentroid.of(polygon(clockwise))[0]);
    assertEquals(
        PolygonCentroid.of(polygon(anticlockwise))[1], PolygonCentroid.of(polygon(clockwise))[1]);
    assertEquals(2.0, PolygonCentroid.of(polygon(clockwise))[1], 0.001);
  }

  /** A U with arms 1 wide and a base 1 deep: its centroid is in the notch. */
  private static final List<List<Number>> U_SHAPE =
      List.of(
          List.of(0, 0),
          List.of(5, 0),
          List.of(5, 5),
          List.of(4, 5),
          List.of(4, 1),
          List.of(1, 1),
          List.of(1, 5),
          List.of(0, 5),
          List.of(0, 0));

  @Test
  void theInnerPointOfASquareIsItsCentroid() {
    assertArrayEquals(new double[] {21, 11}, PolygonCentroid.inner(polygon(square(10, 20, 2))));
  }

  @Test
  void theInnerPointOfAUShapeIsInsideItAndNotNearAnEdge() {
    double[] centroid = PolygonCentroid.of(polygon(U_SHAPE));
    assertTrue(centroid[0] > 1 && centroid[1] > 1 && centroid[1] < 4, "centroid is in the notch");

    double[] position = PolygonCentroid.inner(polygon(U_SHAPE));
    double lat = position[0];
    double lon = position[1];

    // The deepest points are about 0.5 to 0.59 from an edge, so 0.4 of that is at least 0.2.
    assertTrue(lon >= 0.2 && lon <= 4.8 && lat >= 0.2 && lat <= 4.8);
    assertTrue(lat <= 0.8 || lon <= 0.8 || lon >= 4.2, "is outside the notch");
  }

  @Test
  void theInnerPointIsNotInAHole() {
    GeoData withHole =
        new GeoData(
            "Feature",
            null,
            new GeoGeometry("Polygon", List.of(square(0, 0, 10), square(3, 3, 4))));

    double[] position = PolygonCentroid.inner(withHole);

    assertFalse(position[0] > 3 && position[0] < 7 && position[1] > 3 && position[1] < 7);
    assertTrue(position[0] > 0 && position[0] < 10 && position[1] > 0 && position[1] < 10);
  }

  @Test
  void theInnerPointUsesTheLargestPart() {
    GeoData multi =
        new GeoData(
            "Feature",
            null,
            new GeoGeometry(
                "MultiPolygon", List.of(List.of(square(-55, 4, 1)), List.of(square(0, 40, 8)))));

    assertArrayEquals(new double[] {44, 4}, PolygonCentroid.inner(multi));
  }

  @Test
  void theInnerPointOfARingWithNoAreaIsTheAverageOfItsPoints() {
    GeoData line = polygon(List.of(List.of(0, 0), List.of(2, 2), List.of(4, 4)));

    assertArrayEquals(new double[] {2, 2}, PolygonCentroid.inner(line));
  }

  @Test
  void theInnerPointKeepsMoreDecimalsWhenTwoWouldLeaveTheShape() {
    GeoData tiny = polygon(square(10.001, 20.001, 0.002));

    assertArrayEquals(new double[] {20.002, 10.002}, PolygonCentroid.inner(tiny));
  }

  @Test
  void theInnerPointIsTheSameEveryTime() {
    assertArrayEquals(
        PolygonCentroid.inner(polygon(U_SHAPE)), PolygonCentroid.inner(polygon(U_SHAPE)));
  }
}
