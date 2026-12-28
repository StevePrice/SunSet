import { describe, expect, it } from "vitest";
import { reactionSummary, reactionsText } from "@/components/explore-card";
import { EXPLORE_PAGE_SIZE, HOLD_REASONS, parseShow } from "./explore";
import { exploreOpenToEveryone } from "./explore-access";
import { HOLD_TEXT } from "./explore-text";
import { exploreHeadline } from "./response-notice-text";

describe("Explore (PRD 6.14)", () => {
  it("shows ten at a time, in steps of ten, from ?show", () => {
    expect(EXPLORE_PAGE_SIZE).toBe(10);
    expect(parseShow(undefined)).toBe(10);
    expect(parseShow("20")).toBe(20);
    expect(parseShow("25")).toBe(30);
    expect(parseShow("-3")).toBe(10);
    expect(parseShow("lots")).toBe(10);
    expect(parseShow("100000")).toBe(500);
  });

  it("says how many reacted, never who", () => {
    expect(reactionsText(0)).toBeNull();
    expect(reactionsText(1)).toBe("1 reaction");
    expect(reactionsText(7)).toBe("7 reactions");
    expect(reactionSummary({ great: 1, love: 2, wow: 0, hugs: 0, wish: 0 })).toBe("3 reactions: 👍 1 · ❤️ 2");
    expect(reactionSummary({ great: 0, love: 0, wow: 1, hugs: 0, wish: 0 })).toBe("1 reaction: 👏 1");
    expect(reactionSummary({ great: 0, love: 0, wow: 0, hugs: 0, wish: 0 })).toBe("No reactions yet");
    expect(exploreHeadline(1)).toBe("1 person on Explore reacted");
    expect(exploreHeadline(3)).toBe("3 people on Explore reacted");
  });

  it("gives every held-back photo its own reason and a way to ask us to look again", () => {
    for (const reason of HOLD_REASONS) {
      expect(HOLD_TEXT[reason].why).toMatch(/\.$/);
      expect(HOLD_TEXT[reason].lookAgain).toMatch(/Ask us to look again$/);
    }
    expect(HOLD_TEXT.child.lookAgain).toBe("No children in it? Ask us to look again");
  });

  it("is only for admins until EXPLORE_OPEN is true", () => {
    expect(exploreOpenToEveryone("true")).toBe(true);
    expect(exploreOpenToEveryone("false")).toBe(false);
    expect(exploreOpenToEveryone(undefined)).toBe(false);
  });
});
