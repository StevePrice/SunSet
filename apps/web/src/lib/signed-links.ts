// Signatures made with BETTER_AUTH_SECRET, so no new secret is needed:
// - "Turn off these emails" in each response email works without signing in (PRD 6.9b), for the
//   one account it was sent to;
// - the hourly job (worker.ts → /api/jobs/response-emails) proves it comes from the Worker itself.
// Each purpose signs different text, so one signature can never stand in for another.

const encoder = new TextEncoder();

async function hmac(secret: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(text)));
  return btoa(String.fromCharCode(...signature)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Compares in constant time, so a wrong guess takes as long however much of it is right. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function emailsOffSignature(secret: string, userId: string): Promise<string> {
  return hmac(secret, `response-emails-off:${userId}`);
}

export async function checkEmailsOffSignature(secret: string, userId: string, signature: string): Promise<boolean> {
  return same(await emailsOffSignature(secret, userId), signature);
}

/** The "Turn off these emails" link for one account. */
export async function emailsOffUrl(origin: string, secret: string, userId: string): Promise<string> {
  const url = new URL("/emails/off", origin);
  url.searchParams.set("u", userId);
  url.searchParams.set("s", await emailsOffSignature(secret, userId));
  return url.toString();
}

/** Which emails a Turn off link is for: the response email (6.9b) or the friend emails (4g, 1.5). */
export type EmailsKind = "responses" | "friends";

export function friendEmailsOffSignature(secret: string, userId: string): Promise<string> {
  return hmac(secret, `friend-emails-off:${userId}`);
}

export async function checkFriendEmailsOffSignature(secret: string, userId: string, signature: string): Promise<boolean> {
  return same(await friendEmailsOffSignature(secret, userId), signature);
}

/** The "Turn off these emails" link in the friend emails, for one account. */
export async function friendEmailsOffUrl(origin: string, secret: string, userId: string): Promise<string> {
  const url = new URL("/emails/off", origin);
  url.searchParams.set("u", userId);
  url.searchParams.set("s", await friendEmailsOffSignature(secret, userId));
  url.searchParams.set("k", "friends");
  return url.toString();
}

/** The hourly response emails job (worker.ts → /api/jobs/response-emails). */
export const RESPONSE_EMAILS_JOB = "response-emails";

export function jobToken(secret: string, job: string): Promise<string> {
  return hmac(secret, `job:${job}`);
}

export async function checkJobToken(secret: string, job: string, token: string): Promise<boolean> {
  return same(await jobToken(secret, job), token);
}
