import { describe, expect, it } from "vitest";
import { onceLine, ordinal, reasonFromWords } from "./levels";

describe("the Once in a Lifetime line", () => {
  it("counts with ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "103rd"]);
  });

  it("says first, then 2nd, 3rd…", () => {
    expect(onceLine(1)).toBe("This will be your first Once in a Lifetime this year.");
    expect(onceLine(2)).toBe("This will be your 2nd Once in a Lifetime this year.");
  });
});

it("keeps a short reason as it is, and cuts a long one at 15 words", () => {
  expect(reasonFromWords("  Dad walked  to the overlook ")).toBe("Dad walked to the overlook");
  expect(reasonFromWords("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen")).toBe(
    "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen…",
  );
});
