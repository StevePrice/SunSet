import { describe, expect, it } from "vitest";
import { checkEmailsOffSignature, checkJobToken, emailsOffSignature, emailsOffUrl, jobToken } from "./signed-links";

describe("signed links", () => {
  it("accepts the account's own signature and nothing else", async () => {
    const signature = await emailsOffSignature("secret", "user-1");
    expect(signature).toMatch(/^[\w-]{43}$/);
    expect(await checkEmailsOffSignature("secret", "user-1", signature)).toBe(true);
    expect(await checkEmailsOffSignature("secret", "user-2", signature)).toBe(false);
    expect(await checkEmailsOffSignature("other secret", "user-1", signature)).toBe(false);
    expect(await checkEmailsOffSignature("secret", "user-1", "")).toBe(false);
  });

  it("puts the account and signature in the link", async () => {
    const url = new URL(await emailsOffUrl("https://www.sunsetsoulstories.com", "secret", "user-1"));
    expect(url.pathname).toBe("/emails/off");
    expect(url.searchParams.get("u")).toBe("user-1");
    expect(await checkEmailsOffSignature("secret", "user-1", url.searchParams.get("s")!)).toBe(true);
  });

  it("keeps job tokens apart from email signatures", async () => {
    const token = await jobToken("secret", "response-emails");
    expect(await checkJobToken("secret", "response-emails", token)).toBe(true);
    expect(await checkJobToken("secret", "other-job", token)).toBe(false);
    expect(await checkEmailsOffSignature("secret", "response-emails", token)).toBe(false);
  });
});
