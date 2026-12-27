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

// The photo in "Steve sent you a sunset" (Phase 4g, 2.11): email apps load images without signing
// in, so the email links to the photo with a signature for that one sunset. It stops working once
// the owner deletes it.
export function sentBackPhotoSignature(secret: string, sentBackId: string): Promise<string> {
  return hmac(secret, `sent-back-photo:${sentBackId}`);
}

export async function checkSentBackPhotoSignature(secret: string, sentBackId: string, signature: string): Promise<boolean> {
  return same(await sentBackPhotoSignature(secret, sentBackId), signature);
}

export async function sentBackPhotoUrl(origin: string, secret: string, sentBackId: string): Promise<string> {
  const url = new URL(`/api/sent-backs/${sentBackId}/email`, origin);
  url.searchParams.set("s", await sentBackPhotoSignature(secret, sentBackId));
  return url.toString();
}

// Save it to my Journal (Phase 4g, Build Spec 1.4): the keep cookie names a sunset the friend sent,
// signed, so nobody can set the cookie by hand to keep someone else's.
export function keepSignature(secret: string, sentBackId: string): Promise<string> {
  return hmac(secret, `keep-sent-back:${sentBackId}`);
}

/** "<id>.<signature>" */
export async function keepCookieValue(secret: string, sentBackId: string): Promise<string> {
  return `${sentBackId}.${await keepSignature(secret, sentBackId)}`;
}

/** The sunset's id, if the cookie is genuine. */
export async function parseKeepCookie(secret: string, value: string | undefined): Promise<string | null> {
  const [id, signature, extra] = (value ?? "").split(".");
  if (!id || !signature || extra !== undefined || !/^[0-9A-Za-z]{22}$/.test(id)) return null;
  return same(await keepSignature(secret, id), signature) ? id : null;
}
