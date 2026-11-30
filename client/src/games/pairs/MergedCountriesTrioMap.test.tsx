import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  answerPathOptions,
  clueOutlineOptions,
  hiddenBorderOptions,
  mergedShapeOptions,
  RELIEF_TILE_URL,
} from "../../map/constants";
import type { MapProps } from "../../map/MapProps";
import { drawnLayers, drawnTileUrls, addedAttributions, fakeMap } from "../../test/leafletMock";
import { makeCountryTrioRoundData } from "../../test/fixtures";
import MergedCountriesTrioMap from "./MergedCountriesTrioMap";
import type { CountryTrioRound } from "./model";

vi.mock("react-leaflet", async () => await import("../../test/leafletMock"));

// In the fixture the layers start at: Belgium outline 1,1; Luxembourg outline 10,10; the Netherlands
// outline 4,4; the shared borders 7,7; the neighbours 8,8 (Germany) and 9,9 (France).
const OUTLINES = ["1,1", "10,10", "4,4"];
const BORDER = "7,7";
const NEIGHBOURS = ["8,8", "9,9"];

function renderMap(overrides: Partial<MapProps<CountryTrioRound>> = {}) {
  render(
    <MergedCountriesTrioMap
      data={makeCountryTrioRoundData()}
      gaveUp={false}
      gameOver={false}
      hintsUsed={0}
      {...overrides}
    />,
  );
}

const points = () => drawnLayers().map((layer) => layer.point);

beforeEach(() => vi.clearAllMocks());

describe("MergedCountriesTrioMap", () => {
  it("credits Natural Earth", () => {
    renderMap();

    expect(addedAttributions().join(" ")).toContain("Natural Earth");
  });

  it("draws the three countries in the same colour and nothing else while playing", () => {
    renderMap();

    expect(points()).toEqual(OUTLINES);
    expect(drawnLayers().map((layer) => layer.color)).toEqual(OUTLINES.map(() => mergedShapeOptions().color));
    expect(drawnTileUrls()).toEqual([]);
  });

  it("fits the map to the three countries", () => {
    renderMap();

    expect(fakeMap.fitBounds.mock.calls[0][0]).toEqual([
      [49.4, 2.5],
      [53.6, 7.2],
    ]);
  });

  it("adds the surrounding countries under the shape at the first hint", () => {
    renderMap({ hintsUsed: 1 });

    expect(points()).toEqual([...NEIGHBOURS, ...OUTLINES]);
    expect(drawnLayers()[0].color).toBe(clueOutlineOptions().color);
  });

  it("draws the hidden borders over the shape at the second hint", () => {
    renderMap({ hintsUsed: 2 });

    expect(points()).toEqual([...NEIGHBOURS, ...OUTLINES, BORDER]);
    expect(drawnLayers()[5].color).toBe(hiddenBorderOptions().color);
  });

  it("shows the neighbours, the three countries and the relief map once the round is over", () => {
    renderMap({ gameOver: true });

    expect(points()).toEqual([...NEIGHBOURS, ...OUTLINES]);
    expect(drawnLayers()[2].color).toBe(answerPathOptions(false).color);
    expect(drawnTileUrls()).toEqual([RELIEF_TILE_URL]);
  });

  it("colours the outlines differently when the player gave up", () => {
    renderMap({ gameOver: true, gaveUp: true });

    expect(drawnLayers()[2].color).toBe(answerPathOptions(true).color);
  });
});
