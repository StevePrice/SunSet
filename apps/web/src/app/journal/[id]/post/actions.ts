"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { photoKey } from "@/lib/entries";
import { askToLookAgain, postToExplore, removeFromExplore, type PostResult } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";
import { checkForChildren } from "@/lib/story/ai";
import { recordAiCall } from "@/lib/story/sessions";

// Posting to Explore (MVP PRD 6.14, K3 to K5, K11, K12).

/** Post (K3), or Post again after "There are no children in this photo" (K11). */
export async function postAction(entryId: string, withStory: boolean, noChildren: boolean): Promise<PostResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (typeof entryId !== "string" || typeof withStory !== "boolean" || typeof noChildren !== "boolean") return { status: "not_found" };
  const { env } = await getCloudflareContext({ async: true });
  const result = await withDrizzle(async (db) => {
    if (!(await canSeeExplore(db, user.id))) return { status: "not_found" } as const;
    return postToExplore(db, user.id, entryId, { withStory, noChildren }, async () => {
      const object = await env.PHOTOS.get(photoKey(user.id, entryId, "display"));
      if (!object) throw new Error("Photo not found.");
      try {
        const { result, usage } = await checkForChildren(env, await object.arrayBuffer());
        await recordAiCall(db, user.id, "child_check", usage);
        return result;
      } catch (error) {
        console.error("Child check failed:", error);
        await recordAiCall(db, user.id, "child_check", null);
        throw error;
      }
    });
  });
  if (result.status === "posted") await track("explore_posted", user.id, { story: withStory, people: result.people });
  if (result.status === "held") await track("explore_held", user.id, { reason: result.reason });
  revalidatePath(`/journal/${entryId}`);
  revalidatePath("/explore");
  return result;
}

/** Remove from Explore (K5): the sunset stays in the Journal. */
export async function removeFromExploreAction(entryId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (await withDrizzle((db) => removeFromExplore(db, user.id, entryId))) await track("explore_removed", user.id);
  revalidatePath(`/journal/${entryId}`);
  revalidatePath("/explore");
}

/** "Ask us to look again" (K12). */
export async function lookAgainAction(entryId: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const asked = await withDrizzle((db) => askToLookAgain(db, user.id, entryId));
  if (asked) await track("explore_look_again_asked", user.id);
  return asked;
}
