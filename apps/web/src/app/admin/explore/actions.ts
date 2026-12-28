"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { logAdminAction } from "@/lib/admin-log";
import { childCheckFor } from "@/lib/child-check";
import { withDrizzle } from "@/lib/db";
import { hidePost, keepPost, oldChildHolds, recheckChildHold } from "@/lib/explore";

/** Keep: the post stays, or goes live if it was held back (PRD 6.14). Logged. */
export async function keepPostAction(postId: string, wasHeld: boolean): Promise<void> {
  const admin = await requireAdmin();
  await withDrizzle(async (db) => {
    const post = await keepPost(db, postId);
    if (post) await logAdminAction(db, { adminId: admin.id, action: "explore_keep", targetUserId: post.ownerId, entryId: post.entryId, details: { wasHeld } });
  });
  revalidatePath("/admin/explore");
  revalidatePath("/explore");
}

/** Hide: off Explore for good. Logged. */
export async function hidePostAction(postId: string): Promise<void> {
  const admin = await requireAdmin();
  await withDrizzle(async (db) => {
    const post = await hidePost(db, postId);
    if (post) await logAdminAction(db, { adminId: admin.id, action: "explore_hide", targetUserId: post.ownerId, entryId: post.entryId });
  });
  revalidatePath("/admin/explore");
  revalidatePath("/explore");
}

// A batch per click keeps each request short; the first check held back only a few photos.
const RECHECKS_PER_CLICK = 10;

export type RecheckResult = { tried: number; posted: number; lifted: number; held: number; failed: number; left: number };

/**
 * "Check held photos again" (#95): photos the first child check held back, checked with today's
 * rules. Each goes on Explore, has its hold lifted (people in it: the owner confirms), or stays
 * held. Logged.
 */
export async function recheckChildHoldsAction(): Promise<RecheckResult> {
  const admin = await requireAdmin();
  const { env } = await getCloudflareContext({ async: true });
  const result = await withDrizzle(async (db) => {
    const batch = await oldChildHolds(db, RECHECKS_PER_CLICK);
    const counts = { posted: 0, lifted: 0, held: 0, failed: 0 };
    for (const hold of batch) {
      try {
        counts[await recheckChildHold(db, hold, () => childCheckFor(env, db, hold.userId, hold.entryId))]++;
      } catch {
        counts.failed++;
      }
    }
    const left = (await oldChildHolds(db)).length;
    if (batch.length) await logAdminAction(db, { adminId: admin.id, action: "explore_recheck", details: { tried: batch.length, ...counts } });
    return { tried: batch.length, ...counts, left };
  });
  revalidatePath("/admin/explore");
  revalidatePath("/explore");
  return result;
}
