import { describe, expect, it } from "vitest";
import { makeRiverData } from "../../test/fixtures";
import { continentHint, countryCountHint, mainCountryHint, firstLetterHint, textHints } from "./riverHints";

describe("riverHints", () => {
  const river = makeRiverData();

  it("names the continent", () => {
    expect(continentHint(river)).toBe("Continent: Europe");
  });

  it("counts the countries it flows through", () => {
    expect(countryCountHint({ ...river, countries: [] })).toBeNull();
    expect(countryCountHint({ ...river, countries: ["Russia"] })).toBe("Flows through one country");
    expect(countryCountHint({ ...river, countries: ["Romania", "Serbia", "Austria"] })).toBe(
      "Flows through 3 countries",
    );
  });

  it("names the country with the longest stretch, or the only one", () => {
    expect(mainCountryHint(river)).toBe("Its longest stretch is in Romania");
    expect(mainCountryHint({ ...river, countries: ["Russia"] })).toBe("Flows only through Russia");
    expect(mainCountryHint({ ...river, countries: [] })).toBeNull();
  });

  it("says how long the name is when the country shares it", () => {
    expect(
      mainCountryHint({
        ...river,
        name: "Congo",
        additionalNames: [],
        countries: ["Democratic Republic of the Congo"],
      }),
    ).toBe("Its name has 5 letters");
  });

  it("gives the first letter", () => {
    expect(firstLetterHint(river)).toBe("Starts with “D”");
    expect(firstLetterHint({ ...river, name: "  rhine" })).toBe("Starts with “R”");
  });

  it("has no first letter for a blank name", () => {
    expect(firstLetterHint({ ...river, name: " " })).toBeNull();
  });

  it("describes as many clues as there are builders", () => {
    expect(textHints(river, continentHint).description).toBe("Shows a clue");
    expect(textHints(river, continentHint, firstLetterHint).description).toBe("Shows 2 clues, one at a time");
    expect(textHints(river, continentHint, mainCountryHint, firstLetterHint).description).toBe(
      "Shows 3 clues, one at a time",
    );
  });

  it("makes one hint per builder, in order", () => {
    const hints = textHints(river, continentHint, firstLetterHint);

    expect(hints.description).toContain("2 clues");
    expect(hints.text?.(0, [])).toBe("Continent: Europe");
    expect(hints.text?.(1, [])).toBe("Starts with “D”");
    expect(hints.text?.(2, [])).toBeNull();
  });
});
