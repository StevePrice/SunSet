// Sign In Build Spec, Part 3: the messages on the sign-in screens, replacing Better Auth's own.

import { PASSWORD_HINT } from "./password-rules";

export type AuthError = { status: number; code?: string; message?: string };

export const LINK_EXPIRED = "That link has expired. Links work for 15 minutes (reset links for 1 hour). We can send you a new one.";

/** Part 3: what to say for each refusal. Better Auth can't tell a wrong password from no account, on purpose. */
export function signInMessage(error: AuthError): string {
  if (error.status === 429) return "Too many tries. Please wait a minute and try again.";
  if (error.code === "ACCOUNT_DISABLED") return error.message ?? "This account has been disabled.";
  if (error.code === "EMAIL_NOT_VERIFIED" || error.status === 403) return "Please confirm your email first. We've sent you a new link.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.code === "CREDENTIAL_ACCOUNT_NOT_FOUND")
    return "That email and password don't match. Try again, or tap Forgot your password? to choose a new one.";
  if (error.code === "PASSWORD_TOO_SHORT") return "Please use at least 10 characters.";
  // The server's message names what's missing (password-rules.ts).
  if (error.code === "PASSWORD_TOO_WEAK") return error.message ?? PASSWORD_HINT;
  if (error.code === "INVALID_EMAIL") return "Please check your email address.";
  return "Something went wrong. Please try again.";
}

