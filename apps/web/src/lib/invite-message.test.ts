import { describe, expect, it } from "vitest";
import { inviteLink, inviteMessage, isInviteSource } from "./invite-message";

describe("invite message (PRD 6.12d)", () => {
  it("is the PRD's wording with the link at the end", () => {
    expect(inviteMessage("https://www.sunsetsoul.app/invite")).toBe(
      "I keep my sunsets and the stories behind them in Sunset Soul. Start your own sunset Journal: https://www.sunsetsoul.app/invite",
    );
  });

  it("links to /invite on the site", () => {
    expect(inviteLink("https://www.sunsetsoul.app")).toBe("https://www.sunsetsoul.app/invite");
    expect(inviteLink("https://www.sunsetsoul.app/")).toBe("https://www.sunsetsoul.app/invite");
  });

  it("accepts only the two places an invite is sent from", () => {
    expect(isInviteSource("you_screen")).toBe(true);
    expect(isInviteSource("card")).toBe(true);
    expect(isInviteSource("elsewhere")).toBe(false);
  });
});
