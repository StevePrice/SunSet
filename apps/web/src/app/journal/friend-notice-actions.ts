"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { dismissFriendNotice, notThem } from "@/lib/friend-notices";

// Louise is told (Phase 4g, Build Spec 2.8): × and "Not Steve?" on the Journal card.

export async function dismissFriendNoticeAction(id: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (typeof id === "string" && (await withDrizzle((db) => dismissFriendNotice(db, user.id, id)))) {
    await track("notice_dismissed", user.id, { kind: "friend_joined" });
  }
  revalidatePath("/journal");
}

/** The card stays until the page reloads, saying thanks; the team sees it in the activity log. */
export async function notThemAction(id: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (typeof id === "string" && (await withDrizzle((db) => notThem(db, user.id, id)))) await track("notice_not_them", user.id);
}
