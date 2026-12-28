"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { addSharedSunset } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";
import { parseVisitorId, VISITOR_COOKIE } from "@/lib/reaction-input";

/** Add to my Journal on a share link (Phase 4g, decision 2). Returns the copy's id, or null. */
export async function addToJournalAction(shareId: string): Promise<string | null> {
  const user = await getCurrentUser();
  if (!user || typeof shareId !== "string") return null;
  const visitorId = parseVisitorId((await cookies()).get(VISITOR_COOKIE)?.value);
  const { env } = await getCloudflareContext({ async: true });
  const id = await withDrizzle((db) => addSharedSunset(db, env.PHOTOS, user.id, shareId, visitorId));
  if (id) {
    await track("later_link_added", user.id, { share_id: shareId });
    revalidatePath("/journal");
  }
  return id;
}
