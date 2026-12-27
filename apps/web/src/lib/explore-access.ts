// Who can see Explore (MVP PRD 6.14): only people signed in. Until EXPLORE_OPEN is "true", only
// admins (Louise and Steve), so they can post their own sunsets first and Explore never looks
// empty ("Before friends see Explore" in sunset-soul-plan-explore.md). Report and Block come
// before it opens.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isAdmin } from "@/lib/admin";
import type { Db } from "@/lib/db";

export function exploreOpenToEveryone(value: string | undefined): boolean {
  return value === "true";
}

export async function canSeeExplore(db: Db, userId: string): Promise<boolean> {
  const { env } = await getCloudflareContext({ async: true });
  return exploreOpenToEveryone(env.EXPLORE_OPEN) || isAdmin(db, userId);
}
