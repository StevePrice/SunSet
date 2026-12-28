import { describe, expect, it } from "vitest";
import { MAX_NOTE_LENGTH, parseReactionRequest, parseVisitorId } from "./reaction-input";
import { newShareId } from "./shares";

describe("parseReactionRequest", () => {
  it("accepts the four reactions friends can tap only (#99)", () => {
    for (const kind of ["great", "love", "wow", "hugs"]) {
      expect(parseReactionRequest({ action: "toggle", kind })).toEqual({ ok: true, value: { action: "toggle", kind } });
    }
    // Wish I was there is retired: the ones already sent stay, but no new ones.
    expect(parseReactionRequest({ action: "toggle", kind: "wish" }).ok).toBe(false);
    expect(parseReactionRequest({ action: "toggle", kind: "meh" }).ok).toBe(false);
    expect(parseReactionRequest({ action: "toggle" }).ok).toBe(false);
    expect(parseReactionRequest({ action: "delete", kind: "wow" }).ok).toBe(false);
    expect(parseReactionRequest(null).ok).toBe(false);
    expect(parseReactionRequest("wow").ok).toBe(false);
  });

  it("cleans up the first name and requires one when given", () => {
    expect(parseReactionRequest({ action: "toggle", kind: "wow", name: "  Steve\n " })).toEqual({
      ok: true,
      value: { action: "toggle", kind: "wow", name: "Steve" },
    });
    expect(parseReactionRequest({ action: "toggle", kind: "wow", name: "   " })).toEqual({
      ok: false,
      error: "Please type your first name.",
    });
    expect(parseReactionRequest({ action: "toggle", kind: "wow", name: "x".repeat(41) }).ok).toBe(false);
  });

  it("keeps notes to one short line, and a blank note means none", () => {
    expect(parseReactionRequest({ action: "note", note: "  Best   night\nof the trip " })).toEqual({
      ok: true,
      value: { action: "note", note: "Best night of the trip" },
    });
    expect(parseReactionRequest({ action: "note", note: "   " })).toEqual({ ok: true, value: { action: "note", note: null } });
    expect(parseReactionRequest({ action: "note", note: "x".repeat(MAX_NOTE_LENGTH) }).ok).toBe(true);
    expect(parseReactionRequest({ action: "note", note: "x".repeat(MAX_NOTE_LENGTH + 1) })).toEqual({
      ok: false,
      error: `Keep it to ${MAX_NOTE_LENGTH} characters.`,
    });
    expect(parseReactionRequest({ action: "note", note: 42 }).ok).toBe(false);
  });
});

describe("parseVisitorId", () => {
  it("accepts only ids the app made", () => {
    const id = newShareId();
    expect(parseVisitorId(id)).toBe(id);
    expect(parseVisitorId(undefined)).toBeNull();
    expect(parseVisitorId("short")).toBeNull();
    expect(parseVisitorId(`${id.slice(0, 21)};`)).toBeNull();
  });
});

describe("personal links (4f-3)", () => {
  it("says I was there! for the person in the photo, Wish I was there for everyone else", async () => {
    const { reactionLabel } = await import("./reaction-input");
    expect(reactionLabel("wish", true)).toBe("I was there!");
    expect(reactionLabel("wish")).toBe("Wish I was there");
    expect(reactionLabel("love", true)).toBe("Love this!");
  });

  it("accepts only a well-formed personal link token", async () => {
    const { parseReactionRequest } = await import("./reaction-input");
    expect(parseReactionRequest({ action: "toggle", kind: "great", recipient: "A".repeat(22) }).ok).toBe(true);
    expect(parseReactionRequest({ action: "toggle", kind: "great", recipient: "short" }).ok).toBe(false);
  });
});

describe("the reactions offered (#99)", () => {
  it("offers four to family and friends and three on Explore, with the new words and emoji", async () => {
    const { EXPLORE_REACTIONS, FRIEND_REACTIONS, REACTION_LABELS } = await import("./reaction-input");
    const { REACTION_EMOJI } = await import("@/components/reaction-icons");
    expect(FRIEND_REACTIONS.map((k) => `${REACTION_EMOJI[k]} ${REACTION_LABELS[k]}`)).toEqual(["👍 Great shot!", "❤️ Love this!", "👏 Wow!", "🤗 Sending hugs"]);
    expect([...EXPLORE_REACTIONS]).toEqual(["great", "love", "wow"]);
    const offered = [...FRIEND_REACTIONS, ...EXPLORE_REACTIONS].map((k) => REACTION_EMOJI[k]);
    expect(offered).not.toContain("😮");
    expect(offered).not.toContain("🌅");
  });

  it("still shows a Wish I was there someone sent, and only then", async () => {
    const { emptyCounts, FRIEND_REACTIONS, shownKinds } = await import("./reaction-input");
    expect(shownKinds(FRIEND_REACTIONS, emptyCounts())).toEqual(["great", "love", "wow", "hugs"]);
    expect(shownKinds(FRIEND_REACTIONS, { ...emptyCounts(), wish: 2 })).toEqual(["great", "love", "wow", "hugs", "wish"]);
  });
});
