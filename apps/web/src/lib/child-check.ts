// The AI child check on a sunset's display photo (PRD 6.14, #95), for posting to Explore and for
// the admin's "Check held photos again". Every call is counted against the owner's AI use.
import type { Db } from "@/lib/db";
import { photoKey } from "@/lib/entries";
import type { ChildCheckResult } from "@/lib/explore";
import { checkForChildren } from "@/lib/story/ai";
import { recordAiCall } from "@/lib/story/sessions";

type Env = Pick<CloudflareEnv, "PHOTOS" | "ANTHROPIC_API_KEY" | "STORY_MODEL">;

/** Throws when the photo is missing or the check couldn't run. */
export async function childCheckFor(env: Env, db: Db, userId: string, entryId: string): Promise<ChildCheckResult> {
  const object = await env.PHOTOS.get(photoKey(userId, entryId, "display"));
  if (!object) throw new Error("Photo not found.");
  try {
    const { result, usage } = await checkForChildren(env, await object.arrayBuffer());
    await recordAiCall(db, userId, "child_check", usage);
    return result;
  } catch (error) {
    console.error("Child check failed:", error);
    await recordAiCall(db, userId, "child_check", null);
    throw error;
  }
}
