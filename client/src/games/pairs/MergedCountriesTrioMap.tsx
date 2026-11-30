import { GameMap } from "../../map/GameMap";
import { MapProps } from "../../map/MapProps";
import { RevealTiles } from "../../map/RevealTiles";
import { NeighbourOutlines } from "../countries/CountryLayers";
import { CountryTrioRound } from "./model";
import { AnswerOutlines, BoundsFit, HiddenBorder, MergedShape, pairId } from "./PairLayers";

/**
 * Three neighbours filled as one shape on a blank map, like Merged Countries. The first hint adds the
 * countries around them, the second the borders between them.
 */
function MergedCountriesTrioMap({ data, gameOver, gaveUp, hintsUsed }: MapProps<CountryTrioRound>): React.JSX.Element {
  const id = pairId(data);
  return (
    <GameMap>
      <RevealTiles show={gameOver} />
      {(gameOver || hintsUsed >= 1) && <NeighbourOutlines neighbours={data.neighbours} id={id} labelled={gameOver} />}
      {!gameOver && <MergedShape round={data} />}
      {!gameOver && hintsUsed >= 2 && <HiddenBorder data={data.sharedBorders} id={`${id}/borders`} />}
      {gameOver && <AnswerOutlines round={data} gaveUp={gaveUp} />}
      <BoundsFit bounds={data.focus} id={id} refitKey={String(gameOver)} />
    </GameMap>
  );
}

export default MergedCountriesTrioMap;
