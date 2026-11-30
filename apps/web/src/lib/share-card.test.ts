import { describe, expect, it } from "vitest";
import { CARD_LAYOUT, logoChipBox, STORIES_LAYOUT } from "./share-card";

describe("share card layout", () => {
  it("places the link card's logo chip 12pt in, at 2px per point", () => {
    expect(CARD_LAYOUT).toMatchObject({ width: 1200, height: 630, scale: 2, inset: 12 });
    const box = logoChipBox(CARD_LAYOUT);
    expect(box).toMatchObject({ left: 24, top: 24, height: 84, radius: 24, logoHeight: 52 });
    expect(box.width).toBeCloseTo(234.3, 0);
  });

  it("places the Stories card's logo chip 24pt in, at 1080/393 ≈ 2.75px per point", () => {
    expect(STORIES_LAYOUT).toMatchObject({ width: 1080, height: 1920, scale: 2.75, inset: 24 });
    expect(logoChipBox(STORIES_LAYOUT)).toMatchObject({ left: 66, top: 66, height: 115.5, radius: 33, logoHeight: 71.5 });
  });

  it("keeps the logo chip inside the image's top-left quarter", () => {
    for (const layout of [CARD_LAYOUT, STORIES_LAYOUT]) {
      const box = logoChipBox(layout);
      expect(box.left + box.width).toBeLessThan(layout.width / 2);
      expect(box.top + box.height).toBeLessThan(layout.height / 2);
    }
  });
});
