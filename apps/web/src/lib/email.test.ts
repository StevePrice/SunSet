import { describe, expect, it, vi } from "vitest";
import { existingAccountEmail, magicLinkEmail, sendEmail } from "./email";

const message = magicLinkEmail("sam@example.com", "https://www.sunsetsoulstories.com/x?token=a&b=<c>");

describe("email", () => {
  it("escapes the link in the HTML body and keeps it intact in the text body", () => {
    expect(message.html).toContain('href="https://www.sunsetsoulstories.com/x?token=a&#38;b=&#60;c&#62;"');
    expect(message.text).toContain("https://www.sunsetsoulstories.com/x?token=a&b=<c>");
  });

  it("has an HTML version with the logo from the app's own domain, and a plain-text version", () => {
    expect(message.html).toContain('<img src="https://www.sunsetsoulstories.com/brand/sunset-soul-logo-horizontal-transparent-for-light-backgrounds.png"');
    expect(message.html).toContain(">Sign in</a>");
    expect(message.text).not.toContain("<a ");
    expect(message.text.startsWith("Use this link to sign in to Sunset Soul.")).toBe(true);
  });

  it("ends both versions with the copyright line", () => {
    const line = `© ${new Date().getFullYear()} Sunset Soul. All rights reserved.`;
    expect(message.text.endsWith(line)).toBe(true);
    expect(message.html).toContain(line);
  });

  it("logs instead of sending in development", async () => {
    const send = vi.fn();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await sendEmail({ EMAIL: { send } as never, EMAIL_FROM: "Sunset Soul <hello@sunsetsoulstories.com>", NEXTJS_ENV: "development" }, message);
    expect(send).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("sends through the EMAIL binding outside development", async () => {
    const send = vi.fn().mockResolvedValue({ messageId: "1" });
    await sendEmail({ EMAIL: { send } as never, EMAIL_FROM: "Sunset Soul <hello@sunsetsoulstories.com>", NEXTJS_ENV: "" }, message);
    expect(send).toHaveBeenCalledWith({ from: "Sunset Soul <hello@sunsetsoulstories.com>", ...message });
  });

  it("says sign-in links work for 15 minutes", () => {
    expect(message.text).toContain("It expires in 15 minutes.");
  });

  it("S7: welcome back, a sign-in button, a way to choose a password, and nothing changed", () => {
    const s7 = existingAccountEmail("sam@example.com", "https://www.sunsetsoulstories.com/api/auth/magic-link/verify?token=t");
    expect(s7.subject).toBe("You already have a Sunset Soul account");
    expect(s7.html).toContain(">Welcome back</td>");
    expect(s7.html).toContain(">Sign in to your Journal</a>");
    expect(s7.html).toContain('href="https://www.sunsetsoulstories.com/sign-in?mode=forgot"');
    expect(s7.text).toContain("Choose a new password: https://www.sunsetsoulstories.com/sign-in?mode=forgot");
    expect(s7.text).toContain("Nothing has changed on your account.");
    expect(s7.text).not.toContain("If you didn't ask for this");
  });
});
