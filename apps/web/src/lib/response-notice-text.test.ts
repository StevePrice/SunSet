import { describe, expect, it } from "vitest";
import { alsoLine, newTag, noticeHeadline, seeWhatSent, type Responder } from "./response-notice-text";

const steve: Responder = { name: "Steve", kinds: ["love"], added: false, noted: false };
const maria: Responder = { name: "Maria", kinds: ["wow"], added: false, noted: false };

describe("noticeHeadline", () => {
  it("names one friend's warmest reaction, with its emoji", () => {
    expect(noticeHeadline([steve], "sunset")).toEqual({ text: "Steve loved your sunset", emoji: "❤️" });
    expect(noticeHeadline([{ ...steve, kinds: ["wish", "wow"] }], "sunrise")).toEqual({ text: "Steve said Wow! to your sunrise", emoji: "👏" });
    expect(noticeHeadline([{ ...steve, kinds: ["wow", "great"] }], "sunset")).toEqual({ text: "Steve said Great shot! to your sunset", emoji: "👍" });
    expect(noticeHeadline([{ ...steve, kinds: ["hugs"] }], "sunsets")).toEqual({ text: "Steve sent you hugs", emoji: "🤗" });
    expect(noticeHeadline([{ ...steve, kinds: ["wish"] }], "sunset")).toEqual({ text: "Steve reacted to your sunset", emoji: "🌅" });
  });

  it("says what a friend wrote when there's no reaction", () => {
    expect(noticeHeadline([{ ...steve, kinds: [], added: true }], "sunset").text).toBe("Steve added to your story");
    expect(noticeHeadline([{ ...steve, kinds: [], noted: true }], "sunsets").text).toBe("Steve wrote back");
  });

  it("names two friends and counts more", () => {
    expect(noticeHeadline([steve, maria], "sunset")).toEqual({ text: "Steve and Maria responded to your sunset", emoji: null });
    expect(noticeHeadline([steve, maria, { ...maria, name: null }], "sunsets").text).toBe("3 people responded to your sunsets");
  });

  it("calls a friend with no name A friend", () => {
    expect(noticeHeadline([{ ...steve, name: null }], "sunset").text).toBe("A friend loved your sunset");
  });
});

describe("alsoLine", () => {
  it("mentions what one friend wrote as well as reacting", () => {
    expect(alsoLine([{ ...steve, added: true }])).toBe("Steve also added to the story.");
    expect(alsoLine([{ ...steve, noted: true }])).toBe("Steve also wrote back.");
  });

  it("has nothing to add otherwise", () => {
    expect(alsoLine([steve])).toBeNull();
    expect(alsoLine([{ ...steve, kinds: [], added: true }])).toBeNull();
    expect(alsoLine([{ ...steve, added: true }, maria])).toBeNull();
  });
});

describe("seeWhatSent and newTag", () => {
  it("words the email's button", () => {
    expect(seeWhatSent([steve])).toBe("See what Steve sent");
    expect(seeWhatSent([{ ...steve, name: null }])).toBe("See what your friend sent");
    expect(seeWhatSent([steve, maria])).toBe("See what they sent");
  });

  it("tags reactions, or replies with words only", () => {
    expect(newTag([steve])).toBe("New reaction");
    expect(newTag([{ ...steve, kinds: [], added: true }])).toBe("New reply");
  });
});
