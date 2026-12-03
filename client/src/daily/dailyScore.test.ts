import { describe, expect, it } from "vitest";
import { scoreBucket, topPercent } from "./dailyScore";

describe("scoreBucket", () => {
  it.each([
    [0, 0],
    [49, 0],
    [50, 1],
    [499, 9],
    [500, 10],
  ])("puts %i out of 500 in bucket %i", (score, bucket) => {
    expect(scoreBucket(score, 500)).toBe(bucket);
  });
});

describe("topPercent", () => {
  it("counts the bands above, then the others in the player's band by where the score sits in it", () => {
    // 10 players: 3 in the 90s, the player and 2 others in the 80s. 87 is 70% of the way up its band, so 0.3 of
    // the 2 others are taken to be above: 3 + 0.6 + 1 = 4.6 of 10, rounded up.
    const buckets = [0, 0, 0, 1, 1, 2, 0, 0, 3, 3, 0];
    expect(topPercent(buckets, 87, 100, 10)).toBe(46);
    // The bottom and the top of the same band.
    expect(topPercent(buckets, 80, 100, 10)).toBe(60);
    expect(topPercent(buckets, 89, 100, 10)).toBe(42);
  });

  it("is the share above plus the player when the player is alone in the band", () => {
    const buckets = [0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 1];
    expect(topPercent(buckets, 500, 500, 4)).toBe(25);
    expect(topPercent(buckets, 150, 500, 4)).toBe(100);
    // 1 of 3 players is 33.3%, rounded up.
    expect(topPercent([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1], 500, 500, 3)).toBe(34);
  });

  it("counts no one in the perfect band as above a perfect score", () => {
    expect(topPercent([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3], 100, 100, 3)).toBe(34);
  });

  it("stays between 1 and 100 for inconsistent counts", () => {
    expect(topPercent([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 30, 100, 300)).toBe(1);
    expect(topPercent([9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], 0, 100, 3)).toBe(100);
  });
});
