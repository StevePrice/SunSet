// Send Louise a sunset (Phase 4g, Build Spec 1.4 and 2.1–2.3): a friend with a share link replies
// with a sunset of their own and the story behind it. No account needed; only the owner sees it.
// The only module that reads or writes sent_backs.
//
// The friend's side works by share id and visitor, like additions.ts: every public function checks
// the link is still live. The photo is re-encoded on the server before it's stored, so its metadata
// (including any location) never reaches storage; only the time it was taken and the friend's time
// zone are kept.
import { and, count, eq, gte, isNotNull, isNull } from "drizzle-orm";
import { reactionVisitors, sentBacks } from "@/db/schema";
import { liveShare } from "@/lib/additions";
import type { Db } from "@/lib/db";
import { newShareId } from "@/lib/shares";
import { aiCallsToday, DAILY_AI_LIMIT, recordAiCall } from "@/lib/story/sessions";

/** Sunsets one friend can send back in a day (Build Spec 1.4; a setting the team can change). */
export const SENT_BACKS_PER_DAY = 4;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The longest story a friend can send with their sunset (the same as a Journal story). */
export { MAX_STORY_LENGTH as MAX_SENT_BACK_STORY } from "@/lib/entry-input";

export const SENT_BACK_REJECTED = "This one couldn't be sent. Try a sunrise or sunset photo.";
export const SENT_BACK_LIMIT = "You can send more tomorrow.";

/** Where a sunset sent back is kept: under the owner, so deleting their account removes it. */
export function sentBackKey(ownerId: string, sentBackId: string, file: "display.jpg" | "thumb.jpg" | `voice.${string}`): string {
  return `entries/${ownerId}/sent-backs/${sentBackId}/${file}`;
}

async function findDraft(db: Db, shareId: string, visitorId: string) {
  const [row] = await db
    .select()
    .from(sentBacks)
    .where(and(eq(sentBacks.shareId, shareId), eq(sentBacks.visitorId, visitorId), isNull(sentBacks.sentAt)));
  return row ?? null;
}

/** How many sunsets this visitor has sent back in the last day, on any link. */
export async function sentBackToday(db: Db, visitorId: string | null, now = new Date()): Promise<number> {
  if (!visitorId) return 0;
  const [row] = await db
    .select({ n: count() })
    .from(sentBacks)
    .where(and(eq(sentBacks.visitorId, visitorId), isNotNull(sentBacks.sentAt), gte(sentBacks.sentAt, new Date(now.getTime() - DAY_MS))));
  return row?.n ?? 0;
}

/** Whether this visitor can send another today ("You can send more tomorrow" once they can't). */
export async function canSendBack(db: Db, visitorId: string | null, now = new Date()): Promise<boolean> {
  return (await sentBackToday(db, visitorId, now)) < SENT_BACKS_PER_DAY;
}

// ---- The recording, before Send ---------------------------------------------------------------

/**
 * A new R2 key for a recording made on the send screen, before it's uploaded. The caller stores
 * the audio, then calls saveSentBackClip. Null if the link was stopped.
 */
export async function planSentBackClip(db: Db, shareId: string, visitorId: string, extension: string) {
  const share = await liveShare(db, shareId);
  if (!share) return null;
  const draft = await findDraft(db, shareId, visitorId);
  const id = draft?.id ?? newShareId();
  // A new name each time, so Record again never overwrites the clip still being played back.
  return { ...share, id, r2Key: sentBackKey(share.ownerId, id, `voice.${newShareId().slice(0, 8)}.${extension}`) };
}

/**
 * Keeps a just-recorded clip on the visitor's unsent reply, replacing any earlier one. Returns the
 * old recording's key to delete, or "not_found" if the link was stopped meanwhile.
 */
export async function saveSentBackClip(
  db: Db,
  shareId: string,
  visitorId: string,
  clip: { id: string; r2Key: string; contentType: string; durationMs: number; sizeBytes: number },
): Promise<{ oldKey: string | null } | "not_found"> {
  const share = await liveShare(db, shareId);
  if (!share) return "not_found";
  const fields = {
    clipR2Key: clip.r2Key,
    clipContentType: clip.contentType,
    clipDurationMs: clip.durationMs,
    clipSizeBytes: clip.sizeBytes,
    transcript: null,
  };
  const draft = await findDraft(db, shareId, visitorId);
  if (draft) {
    await db.update(sentBacks).set(fields).where(eq(sentBacks.id, draft.id));
    return { oldKey: draft.clipR2Key };
  }
  await db
    .insert(sentBacks)
    .values({ id: clip.id, ownerUserId: share.ownerId, shareId, entryId: share.entryId, visitorId, ...fields });
  return { oldKey: null };
}

/** What speech-to-text heard (only if it's still that recording). */
export async function setSentBackTranscript(db: Db, shareId: string, visitorId: string, r2Key: string, transcript: string): Promise<void> {
  await db
    .update(sentBacks)
    .set({ transcript })
    .where(and(eq(sentBacks.shareId, shareId), eq(sentBacks.visitorId, visitorId), eq(sentBacks.clipR2Key, r2Key), isNull(sentBacks.sentAt)));
}

// ---- Send -------------------------------------------------------------------------------------

export type SendBackPlan = { id: string; ownerId: string; entryId: string };

/**
 * Before the photo is checked and stored: the link is live, and the visitor hasn't reached the
 * day's limit. The id is the unsent reply's (if a recording was made), so its files sit together.
 */
export async function planSendBack(
  db: Db,
  shareId: string,
  visitorId: string,
  now = new Date(),
): Promise<{ status: "ok"; plan: SendBackPlan } | { status: "not_found" } | { status: "limit" }> {
  const share = await liveShare(db, shareId);
  if (!share) return { status: "not_found" };
  if (!(await canSendBack(db, visitorId, now))) return { status: "limit" };
  const draft = await findDraft(db, shareId, visitorId);
  return { status: "ok", plan: { id: draft?.id ?? newShareId(), ...share } };
}

export type SafetyVerdict = "ok" | "rejected";

/**
 * The safety check (Build Spec 1.4, decision 3): is it a sunset or a sunrise, and is it safe. It
 * counts against the owner's daily AI limit: "limited" when they've reached it, "failed" when the
 * check couldn't run. Their AI story help setting doesn't apply: it's about their own sunsets, and
 * this one isn't kept unless it passes.
 */
export async function runSafetyCheck(
  db: Db,
  ownerId: string,
  check: () => Promise<{ verdict: SafetyVerdict; usage: { inputTokens: number; outputTokens: number } | null }>,
): Promise<SafetyVerdict | "limited" | "failed"> {
  if ((await aiCallsToday(db, ownerId)) >= DAILY_AI_LIMIT) return "limited";
  try {
    const { verdict, usage } = await check();
    await recordAiCall(db, ownerId, "sent_back_check", usage);
    return verdict;
  } catch (error) {
    console.error("Sent-back safety check failed:", error);
    await recordAiCall(db, ownerId, "sent_back_check", null);
    return "failed";
  }
}

export type SentBackInput = {
  photo: { r2Key: string; width: number; height: number };
  text: string | null;
  /** Send the recording made on the send screen (if any) with the words. */
  spoken: boolean;
  takenAt: Date | null;
  timeZone: string | null;
};

/**
 * Send: the photo (already re-encoded and stored), the story and the recording, if kept. The owner
 * can see it from now on. Returns the R2 key of a recording that was dropped, for the caller to
 * delete, or "not_found" if the link was stopped meanwhile.
 */
export async function saveSentBack(
  db: Db,
  shareId: string,
  visitorId: string,
  plan: SendBackPlan,
  input: SentBackInput,
  now = new Date(),
): Promise<{ status: "ok"; spoken: boolean; droppedKey: string | null } | { status: "not_found" }> {
  const share = await liveShare(db, shareId);
  if (!share || share.ownerId !== plan.ownerId) return { status: "not_found" };
  const [visitor] = await db.select({ name: reactionVisitors.name }).from(reactionVisitors).where(eq(reactionVisitors.id, visitorId));
  const draft = await findDraft(db, shareId, visitorId);
  const keepClip = input.spoken && draft?.clipR2Key != null;
  const droppedKey = !keepClip && draft?.clipR2Key ? draft.clipR2Key : null;
  const fields = {
    name: visitor?.name ?? null,
    photoR2Key: input.photo.r2Key,
    photoWidth: input.photo.width,
    photoHeight: input.photo.height,
    storyText: input.text,
    takenAt: input.takenAt,
    timeZone: input.timeZone,
    sentAt: now,
    ...(keepClip ? {} : { clipR2Key: null, clipContentType: null, clipDurationMs: null, clipSizeBytes: null, transcript: null }),
  };
  if (draft && draft.id === plan.id) {
    await db.update(sentBacks).set(fields).where(eq(sentBacks.id, draft.id));
  } else {
    await db.insert(sentBacks).values({ id: plan.id, ownerUserId: share.ownerId, shareId, entryId: share.entryId, visitorId, ...fields });
  }
  return { status: "ok", spoken: keepClip, droppedKey };
}
