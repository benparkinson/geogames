import { renderHook } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import {
  removeInProgress,
  resetInProgressStorageForTests,
  startInProgress,
  updateInProgress,
  useInProgressGames,
} from "./inProgressStorage";

const game = (gameId: string, extra = {}) => ({
  gameId,
  gameType: "TRIPOINT",
  round: 0,
  roundCount: 5,
  score: 0,
  expiresAt: Date.now() + 1e7,
  ...extra,
});
const ids = () => renderHook(() => useInProgressGames()).result.current.map((e) => e.gameId);

beforeEach(() => {
  localStorage.clear();
  resetInProgressStorageForTests();
});

describe("inProgressStorage", () => {
  it("keeps the newest 5", () => {
    for (let i = 1; i <= 7; i++) startInProgress(game("g" + i));

    expect(ids()).toEqual(["g3", "g4", "g5", "g6", "g7"]);
  });

  it("replaces a restarted id and moves it to newest", () => {
    startInProgress(game("a"));
    startInProgress(game("b"));
    startInProgress(game("a", { round: 2 }));

    expect(ids()).toEqual(["b", "a"]);
    expect(JSON.parse(localStorage.getItem("gg-in-progress")!)[1].round).toBe(2);
  });

  it("updates only an existing id", () => {
    startInProgress(game("a"));
    updateInProgress("a", { round: 3, score: 17 });
    updateInProgress("unknown", { round: 1, score: 1 });

    const stored = JSON.parse(localStorage.getItem("gg-in-progress")!);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ gameId: "a", round: 3, score: 17 });
  });

  it("removes an entry", () => {
    startInProgress(game("a"));
    startInProgress(game("b"));
    removeInProgress("a");

    expect(ids()).toEqual(["b"]);
  });

  it.each(["not json", '{"a":1}', '[{"gameId":"a"}, 4, null]'])("reads %s as no games", (raw) => {
    localStorage.setItem("gg-in-progress", raw);

    expect(ids()).toEqual([]);
  });

  it("drops expired entries on write", () => {
    startInProgress(game("old", { expiresAt: Date.now() - 1 }));
    startInProgress(game("new"));

    expect(ids()).toEqual(["new"]);
  });

  it("writes nothing when an update changes nothing, or removes an unknown id", () => {
    startInProgress(game("a", { round: 1, score: 5 }));
    const before = localStorage.getItem("gg-in-progress");
    updateInProgress("a", { round: 1, score: 5 });
    removeInProgress("unknown");

    expect(localStorage.getItem("gg-in-progress")).toBe(before);
  });

  it("has no games while pre-rendering", () => {
    startInProgress(game("a"));
    function Probe() {
      return createElement("p", null, String(useInProgressGames().length));
    }

    expect(renderToString(createElement(Probe))).toContain(">0<");
  });
});
