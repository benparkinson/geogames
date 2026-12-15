import { Marker, GeoJSON, Tooltip } from "react-leaflet";
import { CenterUpdater } from "../../map/CenterUpdater";
import { GameMap } from "../../map/GameMap";
import { usePlaceLabel } from "../../i18n/placeLabels";
import { MapProps } from "../../map/MapProps";
import { ReliefTiles } from "../../map/ReliefTiles";
import { answerPathOptions, foundPathOptions } from "../../map/constants";
import { tripointIcon } from "../../map/markerIcons";
import { hintedCountries, TripointRoundData } from "./model";

function TripointMap({
  data: tripoint,
  gaveUp,
  gameOver,
  hintsUsed,
  foundAtHint,
  found = [],
}: MapProps<TripointRoundData>) {
  const label = usePlaceLabel();
  const color = answerPathOptions(gaveUp);
  const position: [number, number] = [tripoint.coordinate.latitude, tripoint.coordinate.longitude];

  const answerBorders = tripoint.countries.map((country) => (
    <GeoJSON key={country.name} data={country.geoData} pathOptions={color}>
      <Tooltip sticky>{label(country.name)}</Tooltip>
    </GeoJSON>
  ));

  // While playing: the hinted countries, and on Easy the ones found, each drawn once; a named one is teal.
  const outlined = new Set([
    ...hintedCountries(tripoint.hintOrder, hintsUsed, foundAtHint),
    ...(tripoint.outlineFound ? found : []),
  ]);
  const clueBorders = tripoint.countries
    .filter((country) => outlined.has(country.name))
    .map((country) => (
      <GeoJSON
        key={country.name}
        data={country.geoData}
        pathOptions={found.includes(country.name) ? foundPathOptions() : color}
      ></GeoJSON>
    ));

  return (
    <GameMap center={position} zoom={4} minZoom={4}>
      <ReliefTiles />
      <Marker icon={tripointIcon} position={position} />
      {gameOver && answerBorders}
      {!gameOver && clueBorders}

      <CenterUpdater center={position} zoom={5} />
    </GameMap>
  );
}

export default TripointMap;
