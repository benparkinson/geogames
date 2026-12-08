package com.parkinson.benjamin.geogames.helper;

import com.parkinson.benjamin.geogames.model.geojson.GeoData;
import java.util.ArrayList;
import java.util.List;

/**
 * The position of a country or lake for distance clues, taken from the largest polygon part. Using
 * only the largest part keeps France in Europe rather than pulling it towards French Guiana.
 *
 * <p>{@link #of} is the area-weighted centroid of that part's outer ring, used for lakes: the
 * centroid of a crescent shape can fall outside it, which does not matter for a clue measured in
 * hundreds of kilometres. {@link #inner} is the country centre, which is always inside the part, so
 * a pin can be drawn there.
 */
public final class PolygonCentroid {

  /** How many grid points {@link #inner} lays along each side of the part's bounding box. */
  private static final int GRID = 81;

  /** How deep a centre must be, as a share of the deepest point found. */
  private static final double MIN_DEPTH = 0.4;

  private PolygonCentroid() {}

  /**
   * @param outline a Polygon or MultiPolygon
   * @return {@code {lat, lon}}, rounded to 2 decimal places
   */
  public static double[] of(GeoData outline) {
    double[] c = centroid(largestPart(outline).get(0));
    return new double[] {round2(c[1]), round2(c[0])};
  }

  /**
   * The centroid of the largest part when that is well inside it (at least {@value #MIN_DEPTH} of
   * the depth of the deepest point), otherwise the nearest grid point to the centroid that is. This
   * tries thousands of points against every edge, so call it offline.
   *
   * @param outline a Polygon or MultiPolygon
   * @return {@code {lat, lon}}, rounded to 2 decimal places, or to 4 where 2 would leave the part
   *     (a thin atoll)
   */
  public static double[] inner(GeoData outline) {
    List<List<double[]>> part = largestPart(outline);
    List<double[]> outer = part.get(0);
    double[] c = centroid(outer);
    if (Math.abs(scaledArea(outer)) < 1e-12) {
      return new double[] {round2(c[1]), round2(c[0])};
    }
    double west = outer.stream().mapToDouble(p -> p[0]).min().orElseThrow();
    double east = outer.stream().mapToDouble(p -> p[0]).max().orElseThrow();
    double south = outer.stream().mapToDouble(p -> p[1]).min().orElseThrow();
    double north = outer.stream().mapToDouble(p -> p[1]).max().orElseThrow();

    double centroidDepth = depth(part, c[0], c[1]);
    double maxDepth = centroidDepth;
    List<double[]> grid = new ArrayList<>(GRID * GRID);
    for (int x = 0; x < GRID; x++) {
      for (int y = 0; y < GRID; y++) {
        double lon = west + (east - west) * x / (GRID - 1);
        double lat = south + (north - south) * y / (GRID - 1);
        double depth = depth(part, lon, lat);
        grid.add(new double[] {lon, lat, depth});
        maxDepth = Math.max(maxDepth, depth);
      }
    }
    double needed = MIN_DEPTH * maxDepth;
    double[] best = c;
    if (centroidDepth < needed) {
      double scale = Math.cos(Math.toRadians(c[1]));
      double bestDistance = Double.POSITIVE_INFINITY;
      for (double[] point : grid) {
        double distance = Math.hypot((point[0] - c[0]) * scale, point[1] - c[1]);
        if (point[2] >= needed && distance < bestDistance) {
          bestDistance = distance;
          best = point;
        }
      }
    }
    double lat = round2(best[1]);
    double lon = round2(best[0]);
    if (depth(part, lon, lat) <= 0) {
      lat = Math.round(best[1] * 10_000) / 10_000.0;
      lon = Math.round(best[0] * 10_000) / 10_000.0;
    }
    return new double[] {lat, lon};
  }

  /** The distance to the nearest edge of any ring of the part: positive inside, else negative. */
  private static double depth(List<List<double[]>> part, double lon, double lat) {
    double scale = Math.cos(Math.toRadians(lat));
    double nearest = Double.POSITIVE_INFINITY;
    boolean inside = false;
    // Even-odd over all the rings at once, so a point in a hole is outside.
    for (List<double[]> ring : part) {
      for (int i = 0; i < ring.size(); i++) {
        double[] a = ring.get(i);
        double[] b = ring.get((i + 1) % ring.size());
        if ((a[1] > lat) != (b[1] > lat)
            && lon < a[0] + (lat - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) {
          inside = !inside;
        }
        double ax = (a[0] - lon) * scale;
        double ay = a[1] - lat;
        double dx = (b[0] - a[0]) * scale;
        double dy = b[1] - a[1];
        double lengthSquared = dx * dx + dy * dy;
        double t =
            lengthSquared == 0 ? 0 : Math.clamp(-(ax * dx + ay * dy) / lengthSquared, 0.0, 1.0);
        nearest = Math.min(nearest, Math.hypot(ax + t * dx, ay + t * dy));
      }
    }
    return inside ? nearest : -nearest;
  }

  /** The rings, outer first, of the polygon part whose outer ring has the largest area. */
  private static List<List<double[]>> largestPart(GeoData outline) {
    List<?> coordinates = outline.geometry().coordinates();
    List<?> polygons =
        outline.geometry().type().equals("Polygon") ? List.of(coordinates) : coordinates;
    List<?> best = null;
    double bestArea = -1;
    for (Object polygon : polygons) {
      List<?> polygonRings = (List<?>) polygon;
      if (polygonRings.isEmpty()) {
        continue;
      }
      double area = Math.abs(scaledArea(ring(polygonRings.get(0))));
      if (area > bestArea) {
        bestArea = area;
        best = polygonRings;
      }
    }
    if (best == null || ((List<?>) best.get(0)).isEmpty()) {
      throw new IllegalArgumentException("Outline has no polygon");
    }
    return best.stream().map(PolygonCentroid::ring).toList();
  }

  private static List<double[]> ring(Object points) {
    List<double[]> ring = new ArrayList<>();
    for (Object point : (List<?>) points) {
      List<?> position = (List<?>) point;
      ring.add(
          new double[] {
            ((Number) position.get(0)).doubleValue(), ((Number) position.get(1)).doubleValue()
          });
    }
    return ring;
  }

  /** Shoelace area with longitudes scaled by cos(mean latitude): only good for comparing parts. */
  private static double scaledArea(List<double[]> ring) {
    double meanLat = ring.stream().mapToDouble(p -> p[1]).average().orElse(0);
    double scale = Math.cos(Math.toRadians(meanLat));
    double sum = 0;
    for (int i = 0; i < ring.size(); i++) {
      double[] a = ring.get(i);
      double[] b = ring.get((i + 1) % ring.size());
      sum += a[0] * scale * b[1] - b[0] * scale * a[1];
    }
    return sum / 2;
  }

  /** {@code {lon, lat}}, unrounded. */
  private static double[] centroid(List<double[]> ring) {
    double area2 = 0;
    double cx = 0;
    double cy = 0;
    for (int i = 0; i < ring.size(); i++) {
      double[] a = ring.get(i);
      double[] b = ring.get((i + 1) % ring.size());
      double cross = a[0] * b[1] - b[0] * a[1];
      area2 += cross;
      cx += (a[0] + b[0]) * cross;
      cy += (a[1] + b[1]) * cross;
    }
    double lon;
    double lat;
    if (Math.abs(area2) < 1e-12) {
      lon = ring.stream().mapToDouble(p -> p[0]).average().orElse(0);
      lat = ring.stream().mapToDouble(p -> p[1]).average().orElse(0);
    } else {
      lon = cx / (3 * area2);
      lat = cy / (3 * area2);
    }
    return new double[] {lon, lat};
  }

  private static double round2(double v) {
    return Math.round(v * 100) / 100.0;
  }
}
