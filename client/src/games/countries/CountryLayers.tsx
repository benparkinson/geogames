import { GeoJSON, Marker, Tooltip } from "react-leaflet";
import type { PlaceTranslations } from "../../api/placeNames";
import { translatedName, usePlaceLabel } from "../../i18n/placeLabels";
import { targetIcon } from "../../map/markerIcons";
import { FitBounds } from "../../map/FitBounds";
import { boundsToLatLng } from "../../map/boundsToLatLng";
import {
  answerPathOptions,
  clueLineOptions,
  clueOutlineOptions,
  hintLineOptions,
  lakeFillOptions,
  minorRiverOptions,
  riverHitLineOptions,
} from "../../map/constants";
import type { PathOptions } from "leaflet";
import type { Geometry } from "geojson";
import type { CountryGeoData, LineGeoData } from "../common/country";
import type { CountryOutline, CountryShape } from "./model";

/** Fits the map to the focus (the largest part and big nearby islands), so overseas parts and the antimeridian don't zoom out to the world. */
export function FocusFit({ country, refitKey }: { country: CountryShape; refitKey?: string }): React.JSX.Element {
  return <FitBounds id={country.name} bounds={boundsToLatLng(country.focus)} refitKey={refitKey} />;
}

/**
 * A pin at the country's centre, which is always inside its largest part, so a gap between the
 * neighbours can't be mistaken for another one. It carries no name and draws no border, so the answer isn't given away.
 */
export function CountryPin({ country }: { country: CountryShape }): React.JSX.Element {
  const { latitude, longitude } = country.centre;
  return <Marker key={`${country.name}/pin`} icon={targetIcon} position={[latitude, longitude]} interactive={false} />;
}

/** The filled outline of each neighbour. */
export function NeighbourOutlines({
  neighbours,
  id,
  labelled = false,
}: {
  neighbours: CountryOutline[];
  id: string;
  /** Show each neighbour's name on hover (once the round is over). */
  labelled?: boolean;
}): React.JSX.Element {
  const label = usePlaceLabel();
  return (
    <>
      {neighbours.map((neighbour) => (
        <GeoJSON key={`${id}/${neighbour.name}`} data={neighbour.outline} pathOptions={clueOutlineOptions()}>
          {labelled && <Tooltip sticky>{label(neighbour.name)}</Tooltip>}
        </GeoJSON>
      ))}
    </>
  );
}

/** Solid lines: the clue while playing, or a hint's lines that can't be mistaken for any others on the map. */
export function ClueLines({ data, id }: { data: LineGeoData; id: string }): React.JSX.Element {
  return <GeoJSON key={id} data={data} pathOptions={clueLineOptions()} />;
}

/** Lines a hint adds beside other lines: dashed and fainter, to tell them apart. */
export function HintLines({ data, id }: { data: LineGeoData; id: string }): React.JSX.Element {
  return <GeoJSON key={id} data={data} pathOptions={hintLineOptions()} />;
}

/** The country's whole outline. Re-created when the round is lost or given up so the colour changes. */
export function AnswerOutline({
  country,
  gaveUp,
  labelled = true,
}: {
  country: CountryShape;
  gaveUp: boolean;
  labelled?: boolean;
}): React.JSX.Element {
  const label = usePlaceLabel();
  return (
    <GeoJSON
      pathOptions={answerPathOptions(gaveUp)}
      data={country.outline}
      key={`${country.name}/outline${gaveUp ? "/gaveUp" : ""}`}
      // An unlabelled outline ignores the pointer, so it never catches the hover meant for the layers
      // beneath or beside it (the city names, the river and lake names).
      interactive={labelled}
    >
      {labelled && <Tooltip sticky>{label(country.name)}</Tooltip>}
    </GeoJSON>
  );
}

/** The rivers of Waterways: the minor ones thin, the major ones over them in the clue line style. */
export function RiverLines({
  major,
  minor,
  id,
}: {
  major: LineGeoData;
  minor: LineGeoData;
  id: string;
}): React.JSX.Element {
  return (
    <>
      <GeoJSON key={`${id}/minor`} data={minor} pathOptions={minorRiverOptions()} />
      <GeoJSON key={`${id}/major`} data={major} pathOptions={clueLineOptions()} />
    </>
  );
}

/** Lakes a hint draws, filled. */
export function LakeFills({ data, id }: { data: CountryGeoData; id: string }): React.JSX.Element {
  return <GeoJSON key={id} data={data} pathOptions={lakeFillOptions()} />;
}

/** The coordinates of each part of a multi-geometry, or none when it has no parts. */
function parts(data: { geometry: { coordinates: unknown } }): unknown[] {
  return data.geometry.coordinates as unknown[];
}

/**
 * Rivers once the round is over: each named line shows its name on hover, through a wide invisible line under it,
 * and the unnamed lines are drawn together, out of the way of the hover. A missing `names` labels nothing.
 */
export function NamedRiverLines({
  data,
  names,
  translations,
  id,
  pathOptions,
}: {
  data: LineGeoData;
  names: (string | null)[] | undefined;
  /** What other languages call the named rivers. */
  translations?: Record<string, PlaceTranslations>;
  id: string;
  pathOptions: PathOptions;
}): React.JSX.Element {
  usePlaceLabel();
  const lines = parts(data);
  const named: number[] = [];
  const unnamed: unknown[] = [];
  lines.forEach((line, index) => {
    if (names?.[index]) {
      named.push(index);
    } else {
      unnamed.push(line);
    }
  });
  const unnamedData = { ...data, geometry: { ...data.geometry, coordinates: unnamed } } as LineGeoData;
  return (
    <>
      {unnamed.length > 0 && (
        <GeoJSON key={`${id}/unnamed`} data={unnamedData} pathOptions={pathOptions} interactive={false} />
      )}
      {named.map((index) => {
        const line = { type: "LineString", coordinates: lines[index] } as Geometry;
        return <GeoJSON key={`${id}/${index}`} data={line} pathOptions={pathOptions} interactive={false} />;
      })}
      {named.map((index) => (
        <GeoJSON
          key={`${id}/${index}/hit`}
          data={{ type: "LineString", coordinates: lines[index] } as Geometry}
          pathOptions={riverHitLineOptions()}
        >
          <Tooltip sticky>{translatedName(names?.[index] ?? "", translations)}</Tooltip>
        </GeoJSON>
      ))}
    </>
  );
}

/** Lakes once the round is over: each named polygon shows its name on hover. */
export function NamedLakeFills({
  data,
  names,
  translations,
  id,
}: {
  data: CountryGeoData;
  names: (string | null)[] | undefined;
  /** What other languages call the named lakes. */
  translations?: Record<string, PlaceTranslations>;
  id: string;
}): React.JSX.Element {
  usePlaceLabel();
  const polygons = parts(data);
  const unnamed: unknown[] = [];
  const named: number[] = [];
  polygons.forEach((polygon, index) => {
    if (names?.[index]) {
      named.push(index);
    } else {
      unnamed.push(polygon);
    }
  });
  const unnamedData = { ...data, geometry: { ...data.geometry, coordinates: unnamed } } as CountryGeoData;
  return (
    <>
      {unnamed.length > 0 && (
        <GeoJSON key={`${id}/unnamed`} data={unnamedData} pathOptions={lakeFillOptions()} interactive={false} />
      )}
      {named.map((index) => (
        <GeoJSON
          key={`${id}/${index}`}
          data={{ type: "Polygon", coordinates: polygons[index] } as Geometry}
          pathOptions={lakeFillOptions()}
        >
          <Tooltip sticky>{translatedName(names?.[index] ?? "", translations)}</Tooltip>
        </GeoJSON>
      ))}
    </>
  );
}
