import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { answerPathOptions, foundPathOptions, RELIEF_TILE_URL } from "../../map/constants";
import type { MapProps } from "../../map/MapProps";
import { drawnLayers, drawnMarkers, drawnTileAttributions, drawnTileUrls, fakeMap } from "../../test/leafletMock";
import { makeTripointData } from "../../test/fixtures";
import TripointMap from "./TripointMap";
import type { TripointRoundData } from "./model";

vi.mock("react-leaflet", async () => await import("../../test/leafletMock"));

// In the fixture Belgium's outline starts at 0,0, the Netherlands' at 1,1 and Germany's at 2,2.
function roundData(): TripointRoundData {
  return { ...makeTripointData(), hintOrder: ["Germany", "Belgium", "Netherlands"], outlineFound: false };
}

function renderMap(overrides: Partial<MapProps<TripointRoundData>> = {}) {
  return render(<TripointMap data={roundData()} gaveUp={false} gameOver={false} hintsUsed={0} {...overrides} />);
}

const points = () => drawnLayers().map((layer) => layer.point);

beforeEach(() => vi.clearAllMocks());

describe("TripointMap", () => {
  it("shows the relief map and a pin on the tripoint but no borders at first", () => {
    renderMap();

    expect(drawnTileUrls()).toEqual([RELIEF_TILE_URL]);
    expect(drawnTileAttributions()).toEqual([""]);
    expect(drawnMarkers()).toEqual([[50.75, 6.02]]);
    expect(drawnLayers()).toEqual([]);
  });

  it("centres the map on the tripoint", () => {
    renderMap();

    expect(fakeMap.setView).toHaveBeenCalledWith([50.75, 6.02], 5);
  });

  it("outlines the hinted countries in hint order, and no others, while playing", () => {
    const first = renderMap({ hintsUsed: 1 });
    expect(points()).toEqual(["2,2"]);
    first.unmount();

    renderMap({ hintsUsed: 2 });
    expect(points()).toEqual(["0,0", "2,2"]);
  });

  it("skips a country the player had already named when the hint was taken", () => {
    renderMap({ hintsUsed: 1, foundAtHint: [["Germany"]] });

    expect(points()).toEqual(["0,0"]);
  });

  it("outlines the found countries while playing on Easy, with no names", () => {
    renderMap({ data: { ...roundData(), outlineFound: true }, found: ["Netherlands"] });

    expect(points()).toEqual(["1,1"]);
    expect(drawnLayers()[0].color).toBe(foundPathOptions().color);
    expect(screen.queryAllByTestId("Tooltip")).toHaveLength(0);
  });

  it("colours a hinted country teal once it is named, and leaves the others black", () => {
    renderMap({ hintsUsed: 2, found: ["Germany"] });

    const colorAt = (point: string) => drawnLayers().find((layer) => layer.point === point)?.color;
    expect(colorAt("2,2")).toBe(foundPathOptions().color);
    expect(colorAt("0,0")).toBe(answerPathOptions(false).color);
    expect(foundPathOptions().color).not.toBe(answerPathOptions(false).color);
  });

  it("draws nothing for a found country on other difficulties", () => {
    renderMap({ found: ["Netherlands"] });

    expect(drawnLayers()).toEqual([]);
  });

  it("draws a country that is both found and hinted once", () => {
    renderMap({ data: { ...roundData(), outlineFound: true }, hintsUsed: 1, found: ["Germany"] });

    expect(points()).toEqual(["2,2"]);
    expect(drawnLayers()[0].color).toBe(foundPathOptions().color);
  });

  it("shows only the three named borders when an Easy round is over", () => {
    renderMap({ data: { ...roundData(), outlineFound: true }, gameOver: true, found: ["Germany"] });

    expect(drawnLayers()).toHaveLength(3);
    expect(screen.getAllByTestId("Tooltip")).toHaveLength(3);
  });

  it("outlines all three countries, named, once the round is over", () => {
    renderMap({ gameOver: true, found: ["Germany"] });

    expect(points().sort()).toEqual(["0,0", "1,1", "2,2"]);
    expect(screen.getAllByTestId("Tooltip").map((tip) => tip.textContent)).toEqual([
      "Belgium",
      "Netherlands",
      "Germany",
    ]);
    expect(drawnLayers().every((layer) => layer.color === answerPathOptions(false).color)).toBe(true);
  });

  it("does not repeat the hint outlines when the round is over", () => {
    renderMap({ gameOver: true, hintsUsed: 3 });

    expect(drawnLayers()).toHaveLength(3);
  });

  it("colours the borders differently when the player gave up", () => {
    renderMap({ gameOver: true, gaveUp: true });

    expect(drawnLayers().every((layer) => layer.color === answerPathOptions(true).color)).toBe(true);
    expect(answerPathOptions(true).color).not.toBe(answerPathOptions(false).color);
  });
});
