"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { CLAIM_COOKIE, claimSunsets, declineClaim, parseClaimCookie } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";

/** The longest list a claim takes: a set holds up to 100, and personal links come on top. */
const MAX_CLAIM = 300;

/**
 * "Add them to my Journal" (Build Spec 2.4b), or straight after Welcome when the link brings one
 * sunset: copies the checked sunsets, then the cookie goes. Returns how many were added.
 */
export async function claimSunsetsAction(entryIds: string[]): Promise<{ added: number }> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const cookieStore = await cookies();
  const claim = parseClaimCookie(cookieStore.get(CLAIM_COOKIE)?.value);
  if (!claim) return { added: 0 };
  const ids = entryIds.filter((id) => typeof id === "string").slice(0, MAX_CLAIM);
  const { env } = await getCloudflareContext({ async: true });
  const result = await withDrizzle((db) => claimSunsets(db, env.PHOTOS, user.id, claim.ref, ids));
  cookieStore.delete(CLAIM_COOKIE);
  if (result) {
    await track("claim_completed", user.id, {
      sunsets_copied: result.added,
      sunsets_offered: result.offered,
      set: claim.ref.kind === "set",
    });
  }
  revalidatePath("/journal");
  return { added: result?.added ?? 0 };
}

/** "None of these are mine": nothing is copied, the team is told, and the Journal opens. */
export async function declineClaimAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const cookieStore = await cookies();
  const claim = parseClaimCookie(cookieStore.get(CLAIM_COOKIE)?.value);
  if (claim) await withDrizzle((db) => declineClaim(db, user.id, claim.ref));
  cookieStore.delete(CLAIM_COOKIE);
  redirect("/journal");
}
