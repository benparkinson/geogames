import { describe, expect, it } from "vitest";
import { makeLakeData } from "../../test/fixtures";
import { continentHint, countryCountHint, mainCountryHint, firstLetterHint, lakeHints } from "./lakeHints";

describe("lakeHints", () => {
  const lake = makeLakeData();

  it("names the continent", () => {
    expect(continentHint(lake)).toBe("Continent: Asia");
  });

  it("counts the countries on its shore", () => {
    expect(countryCountHint({ ...lake, countries: [] })).toBeNull();
    expect(countryCountHint(lake)).toBe("Lies in one country");
    expect(countryCountHint({ ...lake, countries: ["Tanzania", "Kenya", "Uganda"] })).toBe(
      "Its shore touches 3 countries",
    );
  });

  it("says a lake with one country lies entirely in it", () => {
    expect(mainCountryHint(lake)).toBe("Lies entirely in Russia");
  });

  it("names the country with the longest shoreline of a bigger lake", () => {
    expect(mainCountryHint({ ...lake, countries: ["Tanzania", "Kenya", "Uganda"] })).toBe(
      "Its longest shoreline is in Tanzania",
    );
  });

  it("says how long the name is when the country shares it", () => {
    expect(mainCountryHint({ ...lake, name: "Lake Nicaragua", additionalNames: [], countries: ["Nicaragua"] })).toBe(
      "Its name has 2 words: 4 and 9 letters",
    );
  });

  it("gives the first letter", () => {
    expect(firstLetterHint(lake)).toBe("Starts with “B”, not counting words like “Lake” or “River”");
  });

  it("offers the three hints in order, each with text", () => {
    const { text } = lakeHints(lake);

    expect([0, 1, 2].map((i) => text?.(i, []))).toEqual([
      "Continent: Asia",
      "Lies entirely in Russia",
      "Starts with “B”, not counting words like “Lake” or “River”",
    ]);
    expect(text?.(3, [])).toBeNull();
  });

  it("counts the countries instead of naming the continent when the round already shows it", () => {
    const { text, description } = lakeHints(lake, true);

    expect([0, 1, 2].map((i) => text?.(i, []))).toEqual([
      "Lies in one country",
      "Lies entirely in Russia",
      "Starts with “B”, not counting words like “Lake” or “River”",
    ]);
    expect(text?.(3, [])).toBeNull();
    expect(description).toBe("Shows 3 clues, one at a time");
  });
});
