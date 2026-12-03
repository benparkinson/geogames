import { GameMap } from "../../map/GameMap";
import { MapProps } from "../../map/MapProps";
import { RevealTiles } from "../../map/RevealTiles";
import { AnswerOutline, ClueLines } from "./CountryLayers";
import { CapitalDots, CitiesFit, CityDots } from "./CityLayers";
import { CountryCitiesRound } from "./model";

/**
 * The country's cities as dots sized by population on a blank map, with no outline. The first hint
 * adds the coastline. Once the round is over the outline and the relief map appear, the capital is drawn
 * again in its own style, and each dot shows its city's name (the outline itself is not labelled).
 * The map starts framed on the country's main part and every city, so none is off screen.
 */
function CountryCitiesMap({
  data: { country, cities },
  gameOver,
  gaveUp,
  hintsUsed,
}: MapProps<CountryCitiesRound>): React.JSX.Element {
  const hasCoast = country.coast.geometry.coordinates.length > 0;
  return (
    <GameMap>
      <RevealTiles show={gameOver} />
      {gameOver && <AnswerOutline country={country} gaveUp={gaveUp} labelled={false} />}
      {!gameOver && hintsUsed >= 1 && hasCoast && <ClueLines data={country.coast} id={`${country.name}/coast`} />}
      <CityDots cities={cities} labelled={gameOver} />
      {gameOver && <CapitalDots cities={cities} labelled />}
      <CitiesFit country={country} cities={cities} refitKey={String(gameOver)} />
    </GameMap>
  );
}

export default CountryCitiesMap;
