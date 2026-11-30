import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  recordChallengePlayed,
  resetChallengeStorageForTests,
  saveChallengeScore,
  useChallengePlayed,
  useChallengeScore,
} from "./challengeStorage";

beforeEach(() => {
  localStorage.clear();
  resetChallengeStorageForTests();
});

describe("challengeStorage", () => {
  it("finds the score saved for a game, and none for another", () => {
    saveChallengeScore({ gameId: "g1", score: 320, maxScore: 500 });

    expect(renderHook(() => useChallengeScore("g1")).result.current).toEqual({
      gameId: "g1",
      score: 320,
      maxScore: 500,
    });
    expect(renderHook(() => useChallengeScore("g2")).result.current).toBeNull();
  });

  it("finds no score while rendering on the server", () => {
    saveChallengeScore({ gameId: "g1", score: 5, maxScore: 10 });
    function Probe(): React.JSX.Element {
      return <span>{useChallengeScore("g1") === null ? "none" : "found"}</span>;
    }
    expect(renderToString(<Probe />)).toContain("none");
  });

  it("updates a mounted hook when a score is saved", () => {
    const { result } = renderHook(() => useChallengeScore("g1"));
    expect(result.current).toBeNull();

    act(() => saveChallengeScore({ gameId: "g1", score: 10, maxScore: 100 }));

    expect(result.current?.score).toBe(10);
  });

  it("keeps only the last 20 games", () => {
    for (let i = 0; i < 25; i++) saveChallengeScore({ gameId: "g" + i, score: i, maxScore: 100 });

    expect(JSON.parse(localStorage.getItem("gg-challenges")!)).toHaveLength(20);
    expect(renderHook(() => useChallengeScore("g0")).result.current).toBeNull();
    expect(renderHook(() => useChallengeScore("g24")).result.current?.score).toBe(24);
  });

  it("ignores stored text it can't read", () => {
    localStorage.setItem("gg-challenges", '{"gameId":"g1"}');
    expect(renderHook(() => useChallengeScore("g1")).result.current).toBeNull();
    localStorage.setItem("gg-challenges", "not json");
    expect(renderHook(() => useChallengeScore("g1")).result.current).toBeNull();
    localStorage.setItem(
      "gg-challenges",
      JSON.stringify([{ gameId: 1 }, null, { gameId: "g1", score: 5, maxScore: 9 }]),
    );
    expect(renderHook(() => useChallengeScore("g1")).result.current?.score).toBe(5);
  });
});

describe("played challenges", () => {
  afterEach(() => vi.restoreAllMocks());

  const find = (id: string | null) => renderHook(() => useChallengePlayed(id)).result.current;

  it("finds a recorded challenge, and none for another or no id", () => {
    recordChallengePlayed({ challengeId: "c1", score: 320, maxScore: 500 });

    expect(find("c1")).toEqual({ challengeId: "c1", score: 320, maxScore: 500 });
    expect(find("c2")).toBeNull();
    expect(find(null)).toBeNull();
  });

  it("keeps one entry per challenge, the latest", () => {
    recordChallengePlayed({ challengeId: "c1", score: 1, maxScore: 10 });
    recordChallengePlayed({ challengeId: "c1", score: 2, maxScore: 10 });

    expect(JSON.parse(localStorage.getItem("gg-challenges-played")!)).toEqual([
      { challengeId: "c1", score: 2, maxScore: 10 },
    ]);
  });

  it("keeps only the last 50 challenges", () => {
    for (let i = 0; i < 55; i++) recordChallengePlayed({ challengeId: "c" + i, score: i, maxScore: 100 });

    expect(JSON.parse(localStorage.getItem("gg-challenges-played")!)).toHaveLength(50);
    expect(find("c4")).toBeNull();
    expect(find("c5")?.score).toBe(5);
  });

  it("ignores stored text it can't read", () => {
    localStorage.setItem("gg-challenges-played", '{"challengeId":"c1"}');
    expect(find("c1")).toBeNull();
    localStorage.setItem("gg-challenges-played", "not json");
    expect(find("c1")).toBeNull();
    localStorage.setItem(
      "gg-challenges-played",
      JSON.stringify([{ challengeId: 1 }, null, { challengeId: "c2" }, { challengeId: "c1", score: 5, maxScore: 9 }]),
    );
    expect(find("c2")).toBeNull();
    expect(find("c1")?.score).toBe(5);
  });

  it("remembers in memory when storage is blocked", () => {
    for (const method of ["getItem", "setItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error("blocked");
      });
    }

    recordChallengePlayed({ challengeId: "c1", score: 5, maxScore: 9 });

    expect(find("c1")?.score).toBe(5);
  });

  it("finds nothing while rendering on the server", () => {
    recordChallengePlayed({ challengeId: "c1", score: 5, maxScore: 9 });
    function Probe(): React.JSX.Element {
      return <span>{useChallengePlayed("c1") === null ? "none" : "found"}</span>;
    }
    expect(renderToString(<Probe />)).toContain("none");
  });
});
