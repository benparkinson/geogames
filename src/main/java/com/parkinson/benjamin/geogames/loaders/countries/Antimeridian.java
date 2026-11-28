package com.parkinson.benjamin.geogames.loaders.countries;

import static com.parkinson.benjamin.geogames.loaders.countries.CountryRings.area;
import static com.parkinson.benjamin.geogames.loaders.countries.CountryRings.end;
import static com.parkinson.benjamin.geogames.loaders.countries.CountryRings.vertexKey;

import com.parkinson.benjamin.geogames.loaders.countries.CountryRings.Part;
import com.parkinson.benjamin.geogames.loaders.countries.CountryRings.Ring;
import java.util.ArrayList;
import java.util.List;

/**
 * Puts a country that crosses the antimeridian back together for drawing.
 *
 * <p>Natural Earth keeps every longitude within -180..180, so it cuts a part that crosses 180 in
 * two, and a map draws the far piece a whole world away (Russia's Chukotka beside Alaska). Each
 * part is moved by 360 degrees to lie next to the country's largest part (Russia's far east goes
 * to 190), and two pieces cut along the same stretch of 180 are joined into one ring, so the cut
 * is not drawn as a border. Leaflet draws longitudes past 180 where they belong.
 *
 * <p>The vertex keys stay those of the original points, so an edge two countries share still
 * matches. No country shares an edge that is moved.
 */
final class Antimeridian {

  /** How far from 180 a vertex on the cut may be, in degrees. */
  private static final double SEAM_SLACK = 0.0001;

  private Antimeridian() {}

  /** Whether a longitude is on the cut, at -180 or 180 (or 180 after a part moved east). */
  static boolean onSeam(double lon) {
    return Math.abs(Math.abs(lon) - 180) <= SEAM_SLACK;
  }

  /** Whether edge i of a ring runs along the cut. */
  static boolean seamEdge(Ring ring, int i) {
    double a = ring.points().get(i)[0];
    double b = end(ring, i)[0];
    return onSeam(a) && onSeam(b) && Math.abs(a - b) <= 2 * SEAM_SLACK;
  }

  static List<Part> unwrap(List<Part> parts) {
    if (parts.size() < 2) {
      return parts;
    }
    Part largest = parts.get(0);
    for (Part part : parts) {
      if (area(part.outer()) > area(largest.outer())) {
        largest = part;
      }
    }
    double reference = middleLon(largest.outer());
    List<Part> moved = new ArrayList<>();
    for (Part part : parts) {
      double turns = Math.round((reference - middleLon(part.outer())) / 360);
      moved.add(turns == 0 ? part : shift(part, turns * 360));
    }
    return joinCutPieces(moved);
  }

  private static double middleLon(Ring ring) {
    double west = Double.MAX_VALUE;
    double east = -Double.MAX_VALUE;
    for (double[] p : ring.points()) {
      west = Math.min(west, p[0]);
      east = Math.max(east, p[0]);
    }
    return (west + east) / 2;
  }

  private static Part shift(Part part, double degrees) {
    List<Ring> rings = new ArrayList<>();
    for (Ring ring : part.rings()) {
      List<double[]> points = new ArrayList<>();
      for (double[] p : ring.points()) {
        points.add(new double[] {p[0] + degrees, p[1]});
      }
      rings.add(new Ring(points, ring.keys()));
    }
    return new Part(rings);
  }

  // ---- joining the two pieces of a cut part ----

  /** Where a ring's one stretch along the cut starts and ends (point indexes), and at what lon. */
  private record Cut(int start, int end, double lon, double south, double north) {}

  private static List<Part> joinCutPieces(List<Part> parts) {
    List<Part> result = new ArrayList<>(parts);
    boolean joined = true;
    while (joined) {
      joined = false;
      search:
      for (int i = 0; i < result.size(); i++) {
        Cut a = cut(result.get(i).outer());
        if (a == null) {
          continue;
        }
        for (int j = i + 1; j < result.size(); j++) {
          Cut b = cut(result.get(j).outer());
          if (b != null
              && Math.abs(a.lon() - b.lon()) <= 2 * SEAM_SLACK
              && a.south() < b.north()
              && b.south() < a.north()) {
            result.set(i, join(result.get(i), a, result.get(j), b));
            result.remove(j);
            joined = true;
            break search;
          }
        }
      }
    }
    return result;
  }

  /** The ring's stretch along the cut, or null unless it has exactly one (and is not all cut). */
  private static Cut cut(Ring ring) {
    int m = ring.size();
    int start = -1;
    int starts = 0;
    for (int i = 0; i < m; i++) {
      if (seamEdge(ring, i) && !seamEdge(ring, (i + m - 1) % m)) {
        start = i;
        starts++;
      }
    }
    if (starts != 1) {
      return null;
    }
    int end = start;
    double south = Double.MAX_VALUE;
    double north = -Double.MAX_VALUE;
    while (seamEdge(ring, end)) {
      south = Math.min(south, ring.points().get(end)[1]);
      north = Math.max(north, ring.points().get(end)[1]);
      end = (end + 1) % m;
    }
    south = Math.min(south, ring.points().get(end)[1]);
    north = Math.max(north, ring.points().get(end)[1]);
    return new Cut(start, end, ring.points().get(start)[0], south, north);
  }

  /**
   * One part from two cut along the same stretch: the rest of the first ring (from the end of its
   * cut round to the start), then the rest of the second, starting at the end of its cut nearest
   * where the first stopped. The holes of both are kept.
   */
  private static Part join(Part first, Cut a, Part second, Cut b) {
    Ring ringA = first.outer();
    Ring ringB = second.outer();
    double[] stop = ringA.points().get(a.start());
    boolean forward =
        distance(stop, ringB.points().get(b.end()))
            <= distance(stop, ringB.points().get(b.start()));
    List<double[]> points = new ArrayList<>();
    List<String> keys = new ArrayList<>();
    appendRest(ringA, a.end(), a.start(), true, points, keys);
    if (forward) {
      appendRest(ringB, b.end(), b.start(), true, points, keys);
    } else {
      appendRest(ringB, b.start(), b.end(), false, points, keys);
    }
    if (points.size() > 1
        && vertexKey(points.get(0)).equals(vertexKey(points.get(points.size() - 1)))) {
      points.remove(points.size() - 1);
      keys.remove(keys.size() - 1);
    }
    List<Ring> rings = new ArrayList<>();
    rings.add(new Ring(points, keys.toArray(new String[0])));
    rings.addAll(first.rings().subList(1, first.rings().size()));
    rings.addAll(second.rings().subList(1, second.rings().size()));
    return new Part(rings);
  }

  /** The points from index {@code from} to {@code to}, both included, walking either way. */
  private static void appendRest(
      Ring ring, int from, int to, boolean forward, List<double[]> points, List<String> keys) {
    int m = ring.size();
    int step = forward ? 1 : m - 1;
    for (int i = from; ; i = (i + step) % m) {
      double[] point = ring.points().get(i);
      // The two pieces meet at one point with two keys (180 and -180), so compare positions.
      if (points.isEmpty() || !vertexKey(points.get(points.size() - 1)).equals(vertexKey(point))) {
        points.add(point);
        keys.add(ring.keys()[i]);
      }
      if (i == to) {
        return;
      }
    }
  }

  private static double distance(double[] a, double[] b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
}
