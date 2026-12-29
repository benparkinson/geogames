import { describe, expect, it } from "vitest";
import { continentText } from "../games/common/roundView";
import { continentHint as lakeContinentHint } from "../games/lakes/lakeHints";
import type { Lake } from "../games/lakes/model";
import { continentHint as riverContinentHint } from "../games/rivers/riverHints";
import type { River } from "../games/rivers/model";
import { continentName } from "./continents";
import { de } from "./messages/de";
import { en } from "./messages/en";
import { fr } from "./messages/fr";

describe("continentName", () => {
  it("names each continent in the messages' language", () => {
    expect(continentName("North America", de)).toBe("Nordamerika");
    expect(continentName("Oceania", fr)).toBe("Océanie");
    expect(continentName("Europe", en)).toBe("Europe");
  });

  it("keeps a name it doesn't know", () => {
    expect(continentName("Antarctica", de)).toBe("Antarctica");
  });

  it("translates the Easy continent line and the river and lake hints", () => {
    expect(continentText(["Asia", "Europe"], de)).toBe("Kontinente: Asien / Europa");
    expect(riverContinentHint({ continent: "South America" } as River, fr)).toBe("Continent : Amérique du Sud");
    expect(lakeContinentHint({ continent: "Africa" } as Lake, de)).toBe("Kontinent: Afrika");
  });
});
