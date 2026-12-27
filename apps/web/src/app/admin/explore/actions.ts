"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { logAdminAction } from "@/lib/admin-log";
import { withDrizzle } from "@/lib/db";
import { hidePost, keepPost } from "@/lib/explore";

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
