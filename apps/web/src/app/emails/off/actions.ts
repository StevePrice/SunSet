"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { track } from "@/lib/analytics";
import { withDrizzle } from "@/lib/db";
import { setResponseEmails } from "@/lib/response-emails";
import { checkEmailsOffSignature, checkFriendEmailsOffSignature } from "@/lib/signed-links";
import { setFriendEmails } from "@/lib/friend-notices";

/** "Turn off these emails" from a response email, for the account it was sent to. No sign-in. */
export async function turnOffResponseEmailsAction(userId: string, signature: string): Promise<{ ok: boolean }> {
  const { env } = await getCloudflareContext({ async: true });
  if (!(await checkEmailsOffSignature(env.BETTER_AUTH_SECRET, userId, signature))) return { ok: false };
  await withDrizzle((db) => setResponseEmails(db, userId, false));
  await track("response_email_turned_off", userId, { where: "email_link" });
  return { ok: true };
}

/** "Turn off these emails" from a friend email (Phase 4g, 1.5), for the account it was sent to. */
export async function turnOffFriendEmailsAction(userId: string, signature: string): Promise<{ ok: boolean }> {
  const { env } = await getCloudflareContext({ async: true });
  if (typeof userId !== "string" || typeof signature !== "string") return { ok: false };
  if (!(await checkFriendEmailsOffSignature(env.BETTER_AUTH_SECRET, userId, signature))) return { ok: false };
  await withDrizzle((db) => setFriendEmails(db, userId, false));
  await track("friend_emails_turned_off", userId, { where: "email_link" });
  return { ok: true };
}
