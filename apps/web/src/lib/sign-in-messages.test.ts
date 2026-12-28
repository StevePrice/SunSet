import { describe, expect, it } from "vitest";
import { signInMessage } from "./sign-in-messages";

describe("signInMessage", () => {
  it("says a wrong password and no account the same way", () => {
    const wrong = signInMessage({ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" });
    expect(wrong).toBe("That email and password don't match. Try again, or tap Forgot your password? to choose a new one.");
    expect(signInMessage({ status: 401, code: "CREDENTIAL_ACCOUNT_NOT_FOUND" })).toBe(wrong);
  });

  it("keeps the disabled-account message, and asks unconfirmed accounts to confirm", () => {
    expect(signInMessage({ status: 403, code: "ACCOUNT_DISABLED", message: "This account has been disabled." })).toBe("This account has been disabled.");
    expect(signInMessage({ status: 403, code: "EMAIL_NOT_VERIFIED" })).toBe("Please confirm your email first. We've sent you a new link.");
  });

  it("has plain wording for short, weak and rate-limited", () => {
    expect(signInMessage({ status: 400, code: "PASSWORD_TOO_SHORT" })).toBe("Please use at least 10 characters.");
    expect(signInMessage({ status: 400, code: "PASSWORD_TOO_WEAK", message: "Almost there. Please add a number." })).toBe("Almost there. Please add a number.");
    expect(signInMessage({ status: 429 })).toBe("Too many tries. Please wait a minute and try again.");
    expect(signInMessage({ status: 500, code: "WHATEVER" })).toBe("Something went wrong. Please try again.");
  });
});
