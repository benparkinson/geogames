import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  answerPathOptions,
  clueLineOptions,
  lakeFillOptions,
  minorRiverOptions,
  riverHitLineOptions,
  RELIEF_TILE_URL,
} from "../../map/constants";
import type { MapProps } from "../../map/MapProps";
import { resetLanguageForTests } from "../../settings/language";
import { drawnLayers, drawnTileUrls, addedAttributions, fakeMap } from "../../test/leafletMock";
import { makeCountryRiversRoundData, makeCountryShapeData } from "../../test/fixtures";
import CountryRiversMap from "./CountryRiversMap";
import type { CountryRiversRound } from "./model";

vi.mock("react-leaflet", async () => await import("../../test/leafletMock"));

// In the fixture the layers start at: outline 1,1; coast 2,2; land borders 3,3; major rivers 10,10;
// minor rivers 11,11; lakes 12,12.
const OUTLINE = "1,1";
const COAST = "2,2";
const MAJOR = "10,10";
const MINOR = "11,11";
const LAKES = "12,12";

function renderMap(overrides: Partial<MapProps<CountryRiversRound>> = {}, data = makeCountryRiversRoundData()) {
  render(<CountryRiversMap data={data} gaveUp={false} gameOver={false} hintsUsed={0} {...overrides} />);
}

const points = () => drawnLayers().map((layer) => layer.point);

const emptyLines = { type: "MultiLineString", properties: {}, geometry: { type: "MultiLineString", coordinates: [] } };
const noLakes = { type: "MultiPolygon", properties: {}, geometry: { type: "MultiPolygon", coordinates: [] } };

beforeEach(() => vi.clearAllMocks());

describe("CountryRiversMap", () => {
  it("credits Natural Earth", () => {
    renderMap();

    expect(addedAttributions().join(" ")).toContain("Natural Earth");
  });

  it("draws the minor rivers thin and the major rivers over them on a blank map while playing", () => {
    renderMap({}, makeCountryRiversRoundData({ lakes: noLakes as never }));

    expect(points()).toEqual([MINOR, MAJOR]);
    expect(drawnLayers()[0].color).toBe(minorRiverOptions().color);
    expect(drawnLayers()[1].color).toBe(clueLineOptions().color);
    expect(drawnTileUrls()).toEqual([]);
  });

  it("never draws the outline while playing", () => {
    renderMap({ hintsUsed: 3 });

    expect(points()).not.toContain(OUTLINE);
  });

  it("fits the map to the country", () => {
    renderMap();

    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(1);
  });

  it("draws the lakes under the rivers from the start, with no hints", () => {
    renderMap({ hintsUsed: 0 });

    expect(points()).toEqual([LAKES, MINOR, MAJOR]);
    expect(drawnLayers()[0].color).toBe(lakeFillOptions().color);
  });

  it("adds the coastline as a dashed line at the second hint", () => {
    renderMap({ hintsUsed: 2 });

    expect(points()).toEqual([LAKES, COAST, MINOR, MAJOR]);
    expect(drawnLayers()[1].dashed).toBe(true);
  });

  it("draws no lakes for a country without any", () => {
    renderMap({ hintsUsed: 0 }, makeCountryRiversRoundData({ lakes: noLakes as never }));

    expect(points()).toEqual([MINOR, MAJOR]);
  });

  it("draws no coastline for a country without one", () => {
    const landlocked = makeCountryRiversRoundData({
      country: makeCountryShapeData({ coastKm: 0, coast: emptyLines as never }),
    });
    renderMap({ hintsUsed: 2 }, landlocked);

    expect(points()).toEqual([LAKES, MINOR, MAJOR]);
  });

  it("labels nothing and draws every layer as before while playing", () => {
    renderMap({ hintsUsed: 3 });

    expect(points()).toEqual([LAKES, COAST, MINOR, MAJOR]);
    expect(drawnLayers().map((layer) => layer.tooltip)).toEqual(["", "", "", ""]);
  });

  it("shows the relief map and the unlabelled outline, with the rivers and lakes over them, once the round is over", () => {
    renderMap({ gameOver: true, hintsUsed: 3 });

    expect(points().slice(0, 1)).toEqual([OUTLINE]);
    expect(drawnLayers()[0].color).toBe(answerPathOptions(false).color);
    expect(drawnLayers()[0].tooltip).toBe("");
    expect(drawnLayers()[0].interactive).toBe(false);
    expect(drawnTileUrls()).toEqual([RELIEF_TILE_URL]);
    expect(points()).toContain(LAKES);
    expect(points()).toContain(MINOR);
    expect(points()).toContain(MAJOR);
    expect(points()).not.toContain(COAST);
  });

  it("names the river through a wide invisible line and the lake on hover, and leaves unnamed lines silent", () => {
    renderMap({ gameOver: true });

    const layers = drawnLayers();
    const hit = layers.find((layer) => layer.tooltip === "Rhine");
    expect(hit?.point).toBe(MAJOR);
    expect(hit?.weight).toBe(riverHitLineOptions().weight);
    expect(hit?.opacity).toBe(0);
    expect(layers.find((layer) => layer.tooltip === "IJsselmeer")?.point).toBe(LAKES);
    const visibleRiver = layers.find((layer) => layer.point === MAJOR && layer.tooltip === "");
    expect(visibleRiver?.interactive).toBe(false);
    const minor = layers.filter((layer) => layer.point === MINOR);
    expect(minor.map((layer) => layer.tooltip)).toEqual([""]);
    expect(minor[0].interactive).toBe(false);
    expect(layers.map((layer) => layer.tooltip).filter(Boolean)).toEqual(["IJsselmeer", "Rhine"]);
  });

  it("names the rivers and lakes on hover in the player's language, and in English when it has no name", () => {
    localStorage.setItem("gg-language", "de");
    try {
      renderMap(
        { gameOver: true },
        makeCountryRiversRoundData({ nameTranslations: { Rhine: { de: ["Rhein"], fr: ["Rhin"] } } }),
      );

      expect(drawnLayers().find((layer) => layer.tooltip === "Rhein")?.point).toBe(MAJOR);
      expect(
        drawnLayers()
          .map((layer) => layer.tooltip)
          .filter(Boolean),
      ).toEqual(["IJsselmeer", "Rhein"]);
    } finally {
      resetLanguageForTests();
    }
  });

  it("draws the rivers and lakes with no tooltips when the names are missing", () => {
    renderMap(
      { gameOver: true },
      makeCountryRiversRoundData({ majorNames: undefined, minorNames: undefined, lakeNames: undefined }),
    );

    expect(points()).toEqual(expect.arrayContaining([LAKES, MINOR, MAJOR]));
    expect(
      drawnLayers()
        .map((layer) => layer.tooltip)
        .filter(Boolean),
    ).toEqual([]);
  });

  it("colours the outline differently when the player gave up", () => {
    renderMap({ gameOver: true, gaveUp: true });

    expect(drawnLayers()[0].color).toBe(answerPathOptions(true).color);
  });
});
