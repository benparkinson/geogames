import { describe, expect, it } from "vitest";
import { de } from "./de";
import { en } from "./en";
import { fr } from "./fr";

/** One value per call, given for every argument, so each branch on a count, flag or list runs. */
const SAMPLES: unknown[] = [0, 1, 2, 5, 21, "x", true, false, ["a"], ["a", "b"], ["a", "b", "c"]];

/** Calls every message function with sample arguments and collects the text. */
function texts(value: unknown, path: string, out: [string, string][]): void {
  if (typeof value === "string") out.push([path, value]);
  else if (typeof value === "function") {
    const fn = value as (...args: unknown[]) => unknown;
    const samples: unknown[][] = [
      [1, 1, "x"],
      [2, 5, "x"],
      [0, 2, "x"],
      ...SAMPLES.map((sample) => Array<unknown>(Math.max(fn.length, 1)).fill(sample)),
    ];
    for (const args of samples) {
      let result: unknown;
      try {
        result = fn(...args.slice(0, Math.max(fn.length, 1)));
      } catch {
        continue;
      }
      if (typeof result === "string") out.push([path, result]);
    }
  } else if (Array.isArray(value)) value.forEach((item, i) => texts(item, `${path}[${i}]`, out));
  else if (value && typeof value === "object")
    Object.entries(value).forEach(([key, item]) => texts(item, `${path}.${key}`, out));
}

describe.each([
  ["de", de],
  ["fr", fr],
])("%s messages", (_name, messages) => {
  it("has non-empty text for every message, apart from the privacy note English leaves empty", () => {
    const out: [string, string][] = [];
    texts(messages, "m", out);
    expect(out.length).toBeGreaterThan(400);
    expect(out.filter(([, text]) => text.trim() === "")).toEqual([]);
  });

  it("keeps the placeholders of the English text", () => {
    expect(messages.howItWorks.correct).toContain("{points}");
    expect(messages.landing.daily).toContain("{link}");
    expect(messages.daily.nextIn).toContain("{time}");
  });

  it("names the same rounds of every kind, spelling out the usual counts", () => {
    for (const kind of ["tripoint", "round", "map"] as const) {
      expect(messages.challenge.sameRounds(kind, 1)).not.toMatch(/\d/);
      expect(messages.challenge.sameRounds(kind, 5)).not.toMatch(/\d/);
      expect(messages.challenge.sameRounds(kind, 7)).toContain("7");
    }
  });

  it("sets a locale and ordinals", () => {
    expect(messages.common.locale).not.toBe(en.common.locale);
    expect(messages.common.ordinal(2)).toMatch(/2/);
  });
});

describe("english", () => {
  it("has no privacy note", () => {
    expect(en.privacy.englishOnly).toBe("");
  });
});
