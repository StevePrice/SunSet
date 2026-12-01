import { describe, expect, it } from "vitest";
import { DEFAULT_CUTOFFS, finalLevel, parseCutoffs, raysFor, skyLevel } from "./levels";

describe("skyLevel", () => {
  it("uses the agreed cut-offs: 6.0, 7.5 and 9.0", () => {
    expect(skyLevel(5.99)).toBe(0);
    expect(skyLevel(6)).toBe(1);
    expect(skyLevel(7.49)).toBe(1);
    expect(skyLevel(7.5)).toBe(2);
    expect(skyLevel(8.75)).toBe(2);
    expect(skyLevel(9)).toBe(3);
    expect(skyLevel(10)).toBe(3);
  });

  it("follows other cut-offs", () => {
    expect(skyLevel(6.5, [5, 6, 7])).toBe(2);
  });
});

describe("parseCutoffs", () => {
  it("reads three rising numbers", () => {
    expect(parseCutoffs("5.5, 7, 8.5")).toEqual([5.5, 7, 8.5]);
  });

  it("falls back to the defaults for anything else", () => {
    for (const bad of [undefined, "", "6,7", "6,7,x", "9,7.5,6", "6,6,9"]) expect(parseCutoffs(bad)).toEqual(DEFAULT_CUTOFFS);
  });
});

describe("finalLevel", () => {
  it("moves up one for a moment, never past Once in a Lifetime", () => {
    expect(finalLevel(0, false, false)).toBe(0);
    expect(finalLevel(0, true, false)).toBe(1);
    expect(finalLevel(2, true, false)).toBe(3);
    expect(finalLevel(3, true, false)).toBe(3);
  });

  it("is Once in a Lifetime when the person called it", () => {
    expect(finalLevel(1, false, true)).toBe(3);
  });
});

it("draws 2, 3 or 4 rays, and none for Everyday", () => {
  expect([0, 1, 2, 3].map((l) => raysFor(l as 0 | 1 | 2 | 3))).toEqual([0, 2, 3, 4]);
});
