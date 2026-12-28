import { describe, expect, it } from "vitest";
import { entryHasStory, shareMessage } from "./share-message";

describe("shareMessage", () => {
  it("invites the friend to read the story when there is one", () => {
    expect(shareMessage(true)).toBe("I wanted to share this with you. Tap to read the story and respond:");
  });

  it("only invites a response when there's no story", () => {
    expect(shareMessage(false)).toBe("I wanted to share this with you. Tap to respond:");
  });
});

describe("entryHasStory", () => {
  it("counts the owner's story, or the story a friend's copy came with", () => {
    expect(entryHasStory({ story: "Gold over the pier", copy: null })).toBe(true);
    expect(entryHasStory({ story: null, copy: { sharedStory: "Louise's words" } })).toBe(true);
  });

  it("ignores missing or blank stories", () => {
    expect(entryHasStory({ story: null, copy: null })).toBe(false);
    expect(entryHasStory({ story: "  ", copy: { sharedStory: null } })).toBe(false);
  });
});
