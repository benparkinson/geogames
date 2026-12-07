import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { readIntro, resetIntroStorageForTests, useIntroEntry, writeIntro } from "./introStorage";

beforeEach(resetIntroStorageForTests);

describe("introStorage", () => {
  it("has no entry until one is written", () => {
    expect(readIntro()).toBeNull();
  });

  it.each([{ v: 1, status: "dismissed" } as const, { v: 1, status: "started", gameId: "g1" } as const])(
    "keeps a $status entry under gg-intro",
    (entry) => {
      writeIntro(entry);

      expect(readIntro()).toEqual(entry);
      expect(JSON.parse(localStorage.getItem("gg-intro")!)).toEqual(entry);
    },
  );

  it.each([
    "not json",
    "null",
    '"started"',
    '{"v":2,"status":"dismissed"}',
    '{"v":1,"status":"other"}',
    '{"v":1,"status":"started"}',
  ])("treats %s as no entry", (raw) => {
    localStorage.setItem("gg-intro", raw);

    expect(readIntro()).toBeNull();
  });

  it("tells the hook about a write", () => {
    const { result } = renderHook(() => useIntroEntry());
    expect(result.current).toBeNull();

    act(() => writeIntro({ v: 1, status: "dismissed" }));

    expect(result.current).toEqual({ v: 1, status: "dismissed" });
  });
});
