import { describe, expect, it } from "vitest";
import { makeCountryPairRoundData, makeCountryShapeData, makeCountryTrioRoundData } from "../../test/fixtures";
import { coastlinesHint, firstLettersHint, otherBordersHint, surroundingsHint } from "./pairHints";

describe("pair hint builders", () => {
  const round = makeCountryPairRoundData();

  it("gives both first letters in name order", () => {
    expect(firstLettersHint(round)).toBe("Their names start with “B” and “N”");
  });

  it("gives all three first letters of a trio in name order", () => {
    expect(firstLettersHint(makeCountryTrioRoundData())).toBe("Their names start with “B”, “L” and “N”");
  });

  it("skips a generic leading word, like the first-letter hint of the other games", () => {
    const bahamas = makeCountryPairRoundData({
      countries: [makeCountryShapeData({ name: "The Bahamas" }), makeCountryShapeData({ name: "Cuba" })],
    });

    expect(firstLettersHint(bahamas)).toBe("Their names start with “B” and “C”");
  });

  it("has nothing to say about a blank name", () => {
    const blank = makeCountryPairRoundData({
      countries: [makeCountryShapeData({ name: " " }), makeCountryShapeData({ name: "Cuba" })],
    });

    expect(firstLettersHint(blank)).toBeNull();
  });
});

describe("pair map hints", () => {
  const coastal = makeCountryShapeData({ name: "Italy", coastKm: 100 });
  const landlocked = makeCountryShapeData({ name: "Austria", coastKm: 0 });

  it.each([
    [[coastal, coastal], "Both coastlines are on the map"],
    [[landlocked, coastal], "Only one of them has a coastline: it is on the map"],
    [[landlocked, landlocked], "Neither country has a coastline"],
  ])("says how many coastlines there are to draw", (countries, text) => {
    expect(coastlinesHint({ countries })).toBe(text);
  });

  function neighbouring(name: string, ...others: string[]) {
    return makeCountryShapeData({
      name,
      neighbours: others.map((other) => ({ name: other, km: 1, mainland: false, lines: [] })),
    });
  }

  it("shows the other land borders when either country has a third neighbour", () => {
    const countries = [neighbouring("Belgium", "Netherlands"), neighbouring("Netherlands", "Belgium", "Germany")];

    expect(otherBordersHint({ countries })).toBe("The rest of both countries' land borders are on the map");
  });

  it("says so when the pair's only neighbours are each other", () => {
    const countries = [neighbouring("Dominican Republic", "Haiti"), neighbouring("Haiti", "Dominican Republic")];

    expect(otherBordersHint({ countries })).toBe("Neither country has any other land border");
  });

  it("points at the surrounding countries only when there are some", () => {
    const hint = surroundingsHint("on the map", "none");

    expect(hint(makeCountryPairRoundData())).toBe("on the map");
    expect(hint(makeCountryPairRoundData({ neighbours: [] }))).toBe("none");
  });
});
