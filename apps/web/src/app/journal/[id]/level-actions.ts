"use server";

// Rarity levels on Entry Detail: the reveal being seen, "What made it special?" (steps 3 and 4),
// Remove this moment, Undo, the Score details once-in-a-lifetime choice, and the events behind the
// PRD's success measures. All owner-only.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { track, wordBucket } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getEntry, updateEntry } from "@/lib/entries";
import { MAX_STORY_LENGTH } from "@/lib/entry-input";
import { addPersonMoment, callOnce, getLevel, markHowLevelsTapped, markLevelSeen, removeMoment, setLevelSeen, undoOnce } from "@/lib/levels";
import { clipsForAnswer } from "@/lib/story/clips";
import { addTurn, ensureSession, MAX_ANSWER_LENGTH, parseStoryText } from "@/lib/story/sessions";

async function signedIn() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

function refresh(entryId: string) {
  revalidatePath("/journal");
  revalidatePath(`/journal/${entryId}`);
}

/** The reveal played. Returns whether it was the owner's first Special-or-higher sunset. */
export async function levelSeenAction(entryId: string, liftedByMoment: boolean): Promise<{ first: boolean }> {
  const user = await signedIn();
  return withDrizzle(async (db) => {
    const level = await getLevel(db, user.id, entryId);
    if (level?.level == null || (level.levelSeen != null && level.level <= level.levelSeen)) return { first: false };
    const result = await markLevelSeen(db, user.id, entryId);
    await track("level_revealed", user.id, { entry_id: entryId, level: level.level, lifted_by_moment: liftedByMoment });
    if (result.first) await track("first_level_line_shown", user.id, { entry_id: entryId, level: level.level });
    return result;
  });
}

/** The level went down (Remove this moment, Undo): remember it quietly, so a later rise reveals again. */
export async function syncLevelSeenAction(entryId: string): Promise<void> {
  const user = await signedIn();
  await withDrizzle(async (db) => {
    const level = await getLevel(db, user.id, entryId);
    if (level?.level != null && level.levelSeen != null && level.level < level.levelSeen) {
      await setLevelSeen(db, user.id, entryId);
    }
  });
}

/**
 * "Add to my story" in the "What made it special?" sheet: the words go on the end of the story as a
 * new paragraph (and spoken ones to the recording list), the moment is marked as the person's, and
 * the level goes up one, or to Once in a Lifetime when the box was checked.
 */
export async function addMomentAction(
  entryId: string,
  input: { words: string; clipIds?: string[]; once?: boolean },
): Promise<{ error: string } | { ok: true }> {
  const user = await signedIn();
  const words = parseStoryText(input.words, MAX_ANSWER_LENGTH);
  if (!words) return { error: "Say or type a few words first." };
  const { env } = await getCloudflareContext({ async: true });
  return withDrizzle(async (db) => {
    const entry = await getEntry(db, user.id, entryId);
    if (!entry) return { error: "This sunset no longer exists." };
    const story = entry.story?.trim() ? `${entry.story.trim()}\n\n${words}` : words;
    if (story.length > MAX_STORY_LENGTH) return { error: `Your story can be at most ${MAX_STORY_LENGTH} characters. Try fewer words.` };
    const clips = await clipsForAnswer(db, user.id, entryId, (input.clipIds ?? []).slice(0, 20));
    const spoken = clips.some((c) => c.transcript !== null);
    const session = await ensureSession(db, user.id, entryId);
    if (session) {
      await addTurn(db, session, {
        question: "What made it special?",
        answer: words,
        via: spoken ? "spoken" : "typed",
        ...(clips.length && { clipIds: clips.map((c) => c.id) }),
      });
    }
    await updateEntry(db, user.id, entryId, { story });
    await addPersonMoment(db, { ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY, STORY_MODEL: env.STORY_MODEL }, user.id, entryId, words, Boolean(input.once));
    await track("special_moment_added", user.id, { entry_id: entryId, via: spoken ? "spoken" : "typed", words: wordBucket(words) });
    if (input.once) await track("once_called", user.id, { entry_id: entryId, where: "sheet" });
    refresh(entryId);
    return { ok: true };
  });
}

/** Score details: Remove this moment. */
export async function removeMomentAction(entryId: string): Promise<void> {
  const user = await signedIn();
  await withDrizzle(async (db) => {
    if (await removeMoment(db, user.id, entryId)) await track("special_moment_removed", user.id, { entry_id: entryId });
  });
  refresh(entryId);
}

/** Score details, when the AI found the moment: "It was once in a lifetime" → Yes, it was. */
export async function callOnceAction(entryId: string): Promise<void> {
  const user = await signedIn();
  await withDrizzle(async (db) => {
    if (await callOnce(db, user.id, entryId)) await track("once_called", user.id, { entry_id: entryId, where: "score_details" });
  });
  refresh(entryId);
}

/** Score details: "Undo, go back to [level]". */
export async function undoOnceAction(entryId: string): Promise<void> {
  const user = await signedIn();
  await withDrizzle(async (db) => {
    if (await undoOnce(db, user.id, entryId)) await track("once_undone", user.id, { entry_id: entryId });
  });
  refresh(entryId);
}

export type HowLevelsFrom = "first_level" | "quiet_link" | "score_details";
type LevelEvent =
  | { event: "special_moment_link_tapped" }
  | { event: "once_checked"; where: "sheet" | "score_details" }
  | { event: "how_levels_link_shown" }
  | { event: "how_levels_tapped"; where: HowLevelsFrom }
  | { event: "score_details_opened" };

/** The events that start in the browser. A tap on the quiet link also hides it from now on. */
export async function levelEventAction(entryId: string, e: LevelEvent): Promise<void> {
  const user = await signedIn();
  const allowed = ["special_moment_link_tapped", "once_checked", "how_levels_link_shown", "how_levels_tapped", "score_details_opened"];
  if (!allowed.includes(e.event)) return;
  const where = "where" in e && ["sheet", "score_details", "first_level", "quiet_link"].includes(e.where) ? e.where : undefined;
  await withDrizzle(async (db) => {
    if (e.event === "how_levels_tapped" && where === "quiet_link") await markHowLevelsTapped(db, user.id);
  });
  await track(e.event, user.id, { entry_id: entryId, ...(where && { where }) });
}
