"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { track } from "@/lib/analytics";
import { withDrizzle } from "@/lib/db";
import { setResponseEmails } from "@/lib/response-emails";
import { checkEmailsOffSignature } from "@/lib/signed-links";

/** "Turn off these emails" from a response email, for the account it was sent to. No sign-in. */
export async function turnOffResponseEmailsAction(userId: string, signature: string): Promise<{ ok: boolean }> {
  const { env } = await getCloudflareContext({ async: true });
  if (!(await checkEmailsOffSignature(env.BETTER_AUTH_SECRET, userId, signature))) return { ok: false };
  await withDrizzle((db) => setResponseEmails(db, userId, false));
  await track("response_email_turned_off", userId, { where: "email_link" });
  return { ok: true };
}
