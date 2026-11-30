import { describe, expect, it } from "vitest";
import {
  makeCountryCitiesRoundData,
  makeCountryPairRoundData,
  makeCountryTrioRoundData,
  makeCountryRiversRoundData,
  makeCountryShapeRoundData,
  makeLakeRoundData,
  makeRiverRoundData,
  makeTripointData,
} from "../test/fixtures";
import allGameTypes from "../test/game-types.json";
import { GAME_NAMES } from "./names";
import { findGameModule, GAME_MODULES, MENU_OPTIONS, RANDOM_OPTION, ROUND_OPTIONS } from "./registry";

// The shared fixture is in home page order; the extra difficult games get their own section.
// A line marked frontendPending is a type that only the backend has so far.
const gameTypes = (allGameTypes as ((typeof allGameTypes)[number] & { frontendPending?: boolean })[]).filter(
  (g) => !g.frontendPending,
);
const EXTRA_TYPES = gameTypes.filter((g) => g.extraDifficult).map((g) => g.type);

describe("GAME_MODULES", () => {
  it("uses the names the backend understands, in home page order", () => {
    expect(GAME_MODULES.map((m) => m.type)).toEqual(gameTypes.map((g) => g.type));
  });

  it("has a unique type per module", () => {
    expect(new Set(GAME_MODULES.map((m) => m.type)).size).toBe(GAME_MODULES.length);
  });

  it("gives every module a title, description and icon", () => {
    for (const game of GAME_MODULES) {
      expect(game.title).toBe(gameTypes.find((g) => g.type === game.type)?.title);
      expect(game.title).toBe(GAME_NAMES[game.type]);
      expect(game.description).not.toBe("");
      expect(game.Icon).toBeDefined();
      expect(game.Component).toBeDefined();
    }
  });

  it("lists the answers of a tripoint in country order", () => {
    expect(
      findGameModule("TRIPOINT")
        ?.answers(makeTripointData())
        .map((a) => a.name),
    ).toEqual(["Belgium", "Netherlands", "Germany"]);
  });

  it("lists the name of a country", () => {
    expect(
      findGameModule("COUNTRIES_BY_NEIGHBOURS")
        ?.answers(makeCountryShapeRoundData())
        .map((a) => a.name),
    ).toEqual(["Netherlands"]);
  });

  it("lists the name of a river", () => {
    expect(
      findGameModule("RIVERS_BY_SHAPE")
        ?.answers(makeRiverRoundData())
        .map((a) => a.name),
    ).toEqual(["Danube"]);
  });
});

describe("City Map", () => {
  it("lists the name of the country", () => {
    expect(
      findGameModule("COUNTRIES_BY_CITIES")
        ?.answers(makeCountryCitiesRoundData())
        .map((a) => a.name),
    ).toEqual(["Netherlands"]);
  });
});

describe("Waterways", () => {
  it("lists the name of the country", () => {
    expect(
      findGameModule("COUNTRIES_BY_RIVERS")
        ?.answers(makeCountryRiversRoundData())
        .map((a) => a.name),
    ).toEqual(["Netherlands"]);
  });
});

describe("pair games", () => {
  it("lists both countries, in name order", () => {
    expect(
      findGameModule("BORDERS_BY_SHAPE")
        ?.answers(makeCountryPairRoundData())
        .map((a) => a.name),
    ).toEqual(["Belgium", "Netherlands"]);
    expect(
      findGameModule("MERGED_COUNTRIES")
        ?.answers(makeCountryPairRoundData())
        .map((a) => a.name),
    ).toEqual(["Belgium", "Netherlands"]);
  });

  it("lists the three countries of a trio, in name order", () => {
    expect(
      findGameModule("MERGED_COUNTRIES_TRIO")
        ?.answers(makeCountryTrioRoundData())
        .map((a) => a.name),
    ).toEqual(["Belgium", "Luxembourg", "Netherlands"]);
  });
});

describe("lake shapes", () => {
  it("lists the name of a lake", () => {
    expect(
      findGameModule("LAKES_BY_SHAPE")
        ?.answers(makeLakeRoundData())
        .map((a) => a.name),
    ).toEqual(["Lake Baikal"]);
  });
});

describe("findGameModule", () => {
  it("finds a module by its type", () => {
    expect(findGameModule("RIVERS_BY_SHAPE")?.title).toBe("River Shapes");
  });

  it("returns undefined for an unknown type, including the request-only RANDOM", () => {
    expect(findGameModule("SOMETHING_ELSE")).toBeUndefined();
    expect(findGameModule("RANDOM")).toBeUndefined();
  });
});

describe("MENU_OPTIONS", () => {
  it("offers the standard games, then the extra difficult games, then a mix of every game", () => {
    expect(MENU_OPTIONS.map((o) => o.type)).toEqual([
      ...gameTypes.filter((g) => !g.extraDifficult).map((g) => g.type),
      ...EXTRA_TYPES,
      "RANDOM",
    ]);
    expect(MENU_OPTIONS).toContain(RANDOM_OPTION);
  });

  // The backend's GameTypeTest checks the same fixture, which decides what the daily challenge leaves out.
  it("marks as extra difficult the games the backend leaves out of the daily challenge", () => {
    expect(MENU_OPTIONS.filter((o) => o.extraDifficult).map((o) => o.type)).toEqual(EXTRA_TYPES);
  });

  it("gives every option a title, description and icon", () => {
    for (const option of MENU_OPTIONS) {
      expect(option.title).not.toBe("");
      expect(option.description).not.toBe("");
      expect(option.Icon).toBeDefined();
    }
  });
});

describe("ROUND_OPTIONS", () => {
  it("stays within the backend limit of 1 to 10 rounds", () => {
    for (const rounds of ROUND_OPTIONS) {
      expect(rounds).toBeGreaterThanOrEqual(1);
      expect(rounds).toBeLessThanOrEqual(10);
    }
  });
});
