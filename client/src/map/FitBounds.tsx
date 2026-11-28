import { useEffect, useEffectEvent, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { GeoJsonObject } from "geojson";

/**
 * Fits the map to `bounds` when given, otherwise to the extent of `data`, without zooming in past
 * `maxZoom` (7 unless given). Fits again only when `id` or `refitKey` changes.
 *
 * A new `refitKey` says the map's container is changing size: the fit uses the new size, and is repeated once at the
 * next resize (a phone's keyboard closes after the round has ended). Other resizes keep the player's zoom.
 */
export function FitBounds({
  data,
  bounds,
  id,
  maxZoom = 7,
  refitKey,
}: {
  data?: GeoJsonObject;
  bounds?: L.LatLngBoundsExpression;
  id: string;
  maxZoom?: number;
  refitKey?: string;
}): null {
  const map = useMap();

  const fit = useEffectEvent(() => {
    const target = bounds ?? (data ? L.geoJSON(data).getBounds() : undefined);
    if (target) {
      map.fitBounds(target, { padding: [24, 24], maxZoom, animate: false });
    }
  });

  const previousKey = useRef(refitKey);

  useEffect(() => {
    const resizing = previousKey.current !== refitKey;
    previousKey.current = refitKey;
    if (!resizing) {
      fit();
      return;
    }
    // Leaflet caches the container's size until MapResizer's observer fires.
    map.invalidateSize();
    fit();
    const refit = () => fit();
    map.once("resize", refit);
    return () => {
      map.off("resize", refit);
    };
  }, [map, id, refitKey]);

  return null;
}
