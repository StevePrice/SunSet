"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { isFriendReaction, type ReactionKind } from "@/lib/reaction-input";
import { closeSentBackNotice, deleteSentBack, toggleSentBackReaction } from "@/lib/sent-backs";

// Receiving a sunset sent back (Phase 4g, Build Spec 2.8–2.10): × on the Journal card, the owner's
// reactions ("Let Steve know you loved it"), and Delete Steve's sunset.

async function owner() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

export async function closeSentBackNoticeAction(ids: string[]): Promise<void> {
  const user = await owner();
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) return;
  if (await withDrizzle((db) => closeSentBackNotice(db, user.id, ids))) await track("notice_dismissed", user.id, { kind: "sent_back" });
  revalidatePath("/journal");
}

/** Returns the reactions now on, or null if it's gone. */
export async function toggleSentBackReactionAction(id: string, kind: ReactionKind): Promise<ReactionKind[] | null> {
  const user = await owner();
  if (typeof id !== "string" || !isFriendReaction(kind)) return null;
  const result = await withDrizzle((db) => toggleSentBackReaction(db, user.id, id, kind));
  if (result?.includes(kind)) await track("owner_reacted_to_send_back", user.id, { kind });
  return result;
}

/** Delete Steve's sunset: gone for good, its photo and recording too. */
export async function deleteSentBackAction(id: string, back: string): Promise<void> {
  const user = await owner();
  if (typeof id !== "string") return;
  const keys = await withDrizzle((db) => deleteSentBack(db, user.id, id));
  if (keys?.length) {
    const { env } = await getCloudflareContext({ async: true });
    await env.PHOTOS.delete(keys);
  }
  revalidatePath("/account/sent-to-you");
  revalidatePath("/journal");
  // Back where it was opened from (only this app's own pages).
  redirect(typeof back === "string" && /^\/(journal|account)\//.test(back) ? back : "/account/sent-to-you");
}
