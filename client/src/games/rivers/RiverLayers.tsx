import { GeoJSON, Marker, Tooltip } from "react-leaflet";
import { mouthIcon, sourceIcon } from "../../map/markerIcons";
import { answerPathOptions, clueOutlineOptions } from "../../map/constants";
import { usePlaceLabel } from "../../i18n/placeLabels";
import { useMessages } from "../../i18n/useMessages";
import type { Country } from "../common/country";
import type { River } from "./model";

/** The river's line. Re-created when the player gives up so the colour changes. */
export function RiverLine({ river, gaveUp }: { river: River; gaveUp: boolean }): React.JSX.Element {
  return (
    <GeoJSON pathOptions={answerPathOptions(gaveUp)} data={river.geoData} key={river.id + (gaveUp ? "gaveUp" : "")} />
  );
}

/** A green pin where the river starts and a red one where it ends. */
export function EndPins({ river }: { river: River }): React.JSX.Element {
  const m = useMessages().games;
  return (
    <>
      <Marker icon={sourceIcon} position={[river.source.latitude, river.source.longitude]}>
        <Tooltip>{m.start}</Tooltip>
      </Marker>
      <Marker icon={mouthIcon} position={[river.mouth.latitude, river.mouth.longitude]}>
        <Tooltip>{m.end}</Tooltip>
      </Marker>
    </>
  );
}

/** The outline of each country the river flows through. */
export function CountryOutlines({
  countries,
  labelled = false,
}: {
  countries: Country[];
  labelled?: boolean;
}): React.JSX.Element {
  const label = usePlaceLabel();
  return (
    <>
      {countries.map((country) => (
        <GeoJSON key={country.name} data={country.geoData} pathOptions={clueOutlineOptions()}>
          {labelled && <Tooltip sticky>{label(country.name)}</Tooltip>}
        </GeoJSON>
      ))}
    </>
  );
}
