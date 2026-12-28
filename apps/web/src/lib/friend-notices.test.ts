import { describe, expect, it } from "vitest";
import { friendJoinedHeadline, savedLine } from "./friend-notices";
import { checkFriendEmailsOffSignature, emailsOffSignature, friendEmailsOffSignature, friendEmailsOffUrl } from "./signed-links";

describe("Louise is told (Phase 4g)", () => {
  it("says who started a Journal, without guessing anyone's pronouns", () => {
    expect(friendJoinedHeadline("Steve", 8)).toBe("Steve started a Journal with 8 of your sunsets together.");
    expect(friendJoinedHeadline("Steve", 1)).toBe("Steve started a Journal with your sunset.");
    expect(friendJoinedHeadline("Steve", 8)).not.toMatch(/\b(his|her)\b/);
  });

  it("says who saved a sunset", () => {
    expect(savedLine([])).toBeNull();
    expect(savedLine(["Steve"])).toBe("Steve saved it");
    expect(savedLine(["Steve", "Maria"])).toBe("Steve and Maria saved it");
    expect(savedLine(["Steve", "Maria", "Ana"])).toBe("3 people saved it");
  });

  it("signs the friend emails' Turn off link apart from the response email's", async () => {
    const friends = await friendEmailsOffSignature("secret", "user-1");
    expect(friends).not.toBe(await emailsOffSignature("secret", "user-1"));
    expect(await checkFriendEmailsOffSignature("secret", "user-1", friends)).toBe(true);
    expect(await checkFriendEmailsOffSignature("secret", "user-2", friends)).toBe(false);
    expect(await friendEmailsOffUrl("https://example.com", "secret", "user-1")).toMatch(/^https:\/\/example\.com\/emails\/off\?u=user-1&s=.+&k=friends$/);
  });
});
