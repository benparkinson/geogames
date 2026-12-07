import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { CountryShape } from "../countries/model";
import { coastlinesHint, otherBordersHint } from "./pairHints";

const SHAPES = join(process.cwd(), "..", "src", "main", "resources", "processed", "country-shapes");

const shapes = readdirSync(SHAPES)
  .filter((file) => file.endsWith(".json") && file !== "index.json")
  .map((file) => JSON.parse(readFileSync(join(SHAPES, file), "utf8")) as CountryShape);

function pair(...names: string[]) {
  return { countries: names.map((name) => shapes.find((shape) => shape.name === name)!) };
}

describe("pair map hints on the real data", () => {
  it("knows a landlocked pair", () => {
    expect(coastlinesHint(pair("Austria", "Switzerland"))).toBe("Neither country has a coastline");
  });

  it("knows a pair with one coast", () => {
    expect(coastlinesHint(pair("Austria", "Italy"))).toBe("Only one of them has a coastline: it is on the map");
  });

  it("knows a pair with no other land border", () => {
    expect(otherBordersHint(pair("Dominican Republic", "Haiti"))).toBe("Neither country has any other land border");
  });
});
