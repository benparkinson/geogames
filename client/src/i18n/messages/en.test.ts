import { describe, expect, it } from "vitest";
import { gameDescription, gameEasyDescription, gameName } from "../../games/names";
import { mapHint } from "../../games/common/hints";
import { surroundingsHint } from "../../games/pairs/pairHints";
import { en } from "./en";

describe("english messages", () => {
  it("lists words with commas and 'and'", () => {
    expect(en.common.list([])).toBe("");
    expect(en.common.list(["5"])).toBe("5");
    expect(en.common.list(["5", "6"])).toBe("5 and 6");
    expect(en.common.list(["1", "2", "3"])).toBe("1, 2 and 3");
  });

  it("says 'hint' and 'life' in the singular for one", () => {
    expect(en.round.tokens.hintsLeftOf(1, 1)).toBe("1 of 1 hint left");
    expect(en.round.tokens.livesLeftOf(1, 2)).toBe("1 of 2 lives left");
    expect(en.round.tokens.livesLeftOf(1, 1)).toBe("1 of 1 life left");
  });

  it("names a game, its card text and its Easy text, and copes with a game it doesn't know", () => {
    expect(gameName(en, "TRIPOINT")).toBe("Tripoints");
    expect(gameName(en, "NEW_GAME")).toBe("NEW_GAME");
    expect(gameDescription(en, "TRIPOINT")).toBe(en.games.descriptions.TRIPOINT);
    expect(gameDescription(en, "NEW_GAME")).toBe("");
    expect(gameEasyDescription(en, "TRIPOINT")).toBe(en.games.easyDescriptions.TRIPOINT);
    expect(gameEasyDescription(en, "RANDOM")).toBeUndefined();
  });

  it("takes a hint's text as a string or from the messages", () => {
    expect(mapHint("Plain")("x")).toBe("Plain");
    expect(mapHint((m) => m.hints.coastOnMap)("x")).toBe("Its coastline is on the map");
    expect(surroundingsHint("On the map", (m) => m.hints.pairNoOtherBorder)({ neighbours: [] })).toBe(
      "Neither country has any other land border",
    );
  });
});
