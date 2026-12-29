import { clueLineOptions, minorRiverOptions } from "../../map/constants";
import { GameMap } from "../../map/GameMap";
import { MapProps } from "../../map/MapProps";
import { RevealTiles } from "../../map/RevealTiles";
import {
  AnswerOutline,
  FocusFit,
  HintLines,
  LakeFills,
  NamedLakeFills,
  NamedRiverLines,
  RiverLines,
} from "./CountryLayers";
import { CountryRiversRound } from "./model";

/**
 * The rivers inside a country, clipped at its borders, with the major ones thicker, on a blank map.
 * Its lakes are drawn from the start and the second hint adds its coastline. Once the round is over the relief map and
 * the outline appear, and the rivers and lakes stay over them, each showing its name on hover. The outline itself is
 * not labelled: its name would cover the map wherever the pointer missed a river.
 */
function CountryRiversMap({
  data: { country, major, minor, lakes, majorNames, minorNames, lakeNames, nameTranslations },
  gameOver,
  gaveUp,
  hintsUsed,
}: MapProps<CountryRiversRound>): React.JSX.Element {
  const hasLakes = lakes.geometry.coordinates.length > 0;
  const hasCoast = country.coast.geometry.coordinates.length > 0;
  return (
    <GameMap>
      <RevealTiles show={gameOver} />
      {!gameOver && hasLakes && <LakeFills data={lakes} id={`${country.name}/lakes`} />}
      {!gameOver && hintsUsed >= 2 && hasCoast && <HintLines data={country.coast} id={`${country.name}/coast`} />}
      {!gameOver && <RiverLines major={major} minor={minor} id={country.name} />}
      {gameOver && <AnswerOutline country={country} gaveUp={gaveUp} labelled={false} />}
      {gameOver && hasLakes && (
        <NamedLakeFills data={lakes} names={lakeNames} translations={nameTranslations} id={`${country.name}/lakes`} />
      )}
      {gameOver && (
        <NamedRiverLines
          data={minor}
          names={minorNames}
          translations={nameTranslations}
          id={`${country.name}/minor`}
          pathOptions={minorRiverOptions()}
        />
      )}
      {gameOver && (
        <NamedRiverLines
          data={major}
          names={majorNames}
          translations={nameTranslations}
          id={`${country.name}/major`}
          pathOptions={clueLineOptions()}
        />
      )}
      <FocusFit country={country} refitKey={String(gameOver)} />
    </GameMap>
  );
}

export default CountryRiversMap;
