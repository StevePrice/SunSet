// Send Louise a sunset (Phase 4g, Build Spec 1.4 and 2.1–2.3): a friend with a share link replies
// with a sunset of their own and the story behind it. No account needed; only the owner sees it.
// The only module that reads or writes sent_backs.
//
// The friend's side works by share id and visitor, like additions.ts: every public function checks
// the link is still live. The photo is re-encoded on the server before it's stored, so its metadata
// (including any location) never reaches storage; only the time it was taken and the friend's time
// zone are kept.
import { and, count, desc, eq, gte, inArray, isNotNull, isNull, lte } from "drizzle-orm";
import { entries, reactionVisitors, sentBackReactions, sentBacks, storyClips, users } from "@/db/schema";
import { liveShare } from "@/lib/additions";
import type { Db } from "@/lib/db";
import { sentBackEmail, type EmailMessage } from "@/lib/email";
import { friendEmailsOffUrl, sentBackPhotoUrl } from "@/lib/signed-links";
import { createEntry, photoKey } from "@/lib/entries";
import { REACTION_KINDS, type ReactionKind } from "@/lib/reaction-input";
import { autoSkyMoment } from "@/lib/sky-moment";
import { clipKey } from "@/lib/story/clips";
import { newShareId } from "@/lib/shares";
import { aiCallsToday, DAILY_AI_LIMIT, recordAiCall } from "@/lib/story/sessions";

/** Sunsets one friend can send back in a day (Build Spec 1.4; a setting the team can change). */
export const SENT_BACKS_PER_DAY = 4;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Wait this long after a sunset is sent before emailing, so a friend sending two gets one email. */
const SETTLE_MS = 10 * 60 * 1000;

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

// ---- Owner only, by user id (Build Spec 2.8–2.11) --------------------------------------------
// Every query is scoped to the owner and leaves out what they deleted and unsent recordings.

const mine = (ownerId: string) => and(eq(sentBacks.ownerUserId, ownerId), isNotNull(sentBacks.sentAt), isNull(sentBacks.deletedAt));

export type SentBack = {
  id: string;
  /** The friend's first name ("A friend" if they never gave one). */
  name: string;
  sentAt: Date;
  storyText: string | null;
  spoken: boolean;
  durationMs: number | null;
  transcribed: boolean;
  photoWidth: number;
  photoHeight: number;
  /** The sunset it replied to, or null once the owner deleted it. */
  entry: { id: string; title: string | null; takenAt: Date; timeZone: string | null } | null;
  /** Not opened yet. */
  isNew: boolean;
  reactions: ReactionKind[];
  /** The friend saved it to their own Journal (Keeping it, step 7). */
  saved: boolean;
};

const sentBackColumns = {
  id: sentBacks.id,
  name: sentBacks.name,
  sentAt: sentBacks.sentAt,
  storyText: sentBacks.storyText,
  clipR2Key: sentBacks.clipR2Key,
  clipDurationMs: sentBacks.clipDurationMs,
  transcript: sentBacks.transcript,
  photoWidth: sentBacks.photoWidth,
  photoHeight: sentBacks.photoHeight,
  seenAt: sentBacks.seenAt,
  savedEntryId: sentBacks.savedEntryId,
  entryId: entries.id,
  entryTitle: entries.title,
  entryTakenAt: entries.takenAt,
  entryTimeZone: entries.timeZone,
};

type SentBackRow = { [K in keyof typeof sentBackColumns]: (typeof sentBackColumns)[K]["_"]["data"] | null };

async function withReactions(db: Db, rows: SentBackRow[]): Promise<SentBack[]> {
  const ids = rows.map((r) => r.id!);
  const reactions = ids.length
    ? await db.select().from(sentBackReactions).where(inArray(sentBackReactions.sentBackId, ids))
    : [];
  return rows.map((r) => ({
    id: r.id!,
    name: r.name?.trim() || "A friend",
    sentAt: r.sentAt!,
    storyText: r.storyText,
    spoken: r.clipR2Key !== null,
    durationMs: r.clipDurationMs,
    transcribed: r.clipR2Key !== null && r.transcript !== null,
    photoWidth: r.photoWidth ?? 1,
    photoHeight: r.photoHeight ?? 1,
    entry: r.entryId ? { id: r.entryId, title: r.entryTitle, takenAt: r.entryTakenAt!, timeZone: r.entryTimeZone } : null,
    isNew: r.seenAt === null,
    reactions: REACTION_KINDS.filter((k) => reactions.some((x) => x.sentBackId === r.id && x.kind === k)),
    saved: r.savedEntryId !== null,
  }));
}

const selectSentBacks = (db: Db) => db.select(sentBackColumns).from(sentBacks).leftJoin(entries, eq(entries.id, sentBacks.entryId));

/** Sent to you (2.10): every sunset friends sent back, newest first. */
export async function listSentToYou(db: Db, ownerId: string): Promise<SentBack[]> {
  return withReactions(db, await selectSentBacks(db).where(mine(ownerId)).orderBy(desc(sentBacks.sentAt)));
}

/** The ones sent back for one of the owner's sunsets (From your friends, 2.9), newest first. */
export async function sentBacksForEntry(db: Db, ownerId: string, entryId: string): Promise<SentBack[]> {
  return withReactions(
    db,
    await selectSentBacks(db)
      .where(and(mine(ownerId), eq(sentBacks.entryId, entryId)))
      .orderBy(desc(sentBacks.sentAt)),
  );
}

export async function getSentBack(db: Db, ownerId: string, id: string): Promise<SentBack | null> {
  const [row] = await selectSentBacks(db).where(and(mine(ownerId), eq(sentBacks.id, id)));
  return row ? (await withReactions(db, [row]))[0] : null;
}

/** How many the owner hasn't opened yet (the count on the You screen's Sent to you row). */
export async function newSentBackCount(db: Db, ownerId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(sentBacks)
    .where(and(mine(ownerId), isNull(sentBacks.seenAt)));
  return row?.n ?? 0;
}

/** On screen now, so they're not new any more (and their Journal card goes). */
export async function markSentBacksSeen(db: Db, ownerId: string, ids: string[], now = new Date()): Promise<void> {
  if (!ids.length) return;
  await db
    .update(sentBacks)
    .set({ seenAt: now })
    .where(and(mine(ownerId), inArray(sentBacks.id, ids), isNull(sentBacks.seenAt)));
}

/** Whose it is (for the email's photo link, which has no session). Null once deleted. */
export async function sentBackOwner(db: Db, id: string): Promise<string | null> {
  const [row] = await db
    .select({ ownerId: sentBacks.ownerUserId })
    .from(sentBacks)
    .where(and(eq(sentBacks.id, id), isNotNull(sentBacks.sentAt), isNull(sentBacks.deletedAt)));
  return row?.ownerId ?? null;
}

/** The photo's R2 key, for the owner's photo route. */
export async function sentBackPhotoKey(db: Db, ownerId: string, id: string, variant: "display" | "thumb"): Promise<string | null> {
  const [row] = await db.select({ key: sentBacks.photoR2Key }).from(sentBacks).where(and(mine(ownerId), eq(sentBacks.id, id)));
  if (!row?.key) return null;
  return variant === "display" ? row.key : row.key.replace(/display\.jpg$/, "thumb.jpg");
}

/** The recording, for playback by the owner. */
export async function sentBackClip(db: Db, ownerId: string, id: string): Promise<{ r2Key: string; contentType: string; sizeBytes: number } | null> {
  const [row] = await db
    .select({ r2Key: sentBacks.clipR2Key, contentType: sentBacks.clipContentType, sizeBytes: sentBacks.clipSizeBytes })
    .from(sentBacks)
    .where(and(mine(ownerId), eq(sentBacks.id, id)));
  if (!row?.r2Key || !row.contentType || row.sizeBytes === null) return null;
  return { r2Key: row.r2Key, contentType: row.contentType, sizeBytes: row.sizeBytes };
}

/** "Let Steve know you loved it": turns one of the four on or off. Returns the reactions now on, or null. */
export async function toggleSentBackReaction(db: Db, ownerId: string, id: string, kind: ReactionKind): Promise<ReactionKind[] | null> {
  const found = await getSentBack(db, ownerId, id);
  if (!found) return null;
  if (found.reactions.includes(kind)) {
    await db.delete(sentBackReactions).where(and(eq(sentBackReactions.sentBackId, id), eq(sentBackReactions.kind, kind)));
    return found.reactions.filter((k) => k !== kind);
  }
  await db.insert(sentBackReactions).values({ sentBackId: id, kind }).onConflictDoNothing();
  return REACTION_KINDS.filter((k) => k === kind || found.reactions.includes(k));
}

/**
 * Delete Steve's sunset: gone for the owner for good, files included. The row stays (marked
 * deleted, its story and files cleared) so a friend who saved it keeps their own copy's link.
 * Returns the R2 keys to delete, or null if there was nothing to delete.
 */
export async function deleteSentBack(db: Db, ownerId: string, id: string, now = new Date()): Promise<string[] | null> {
  const [row] = await db
    .select({ photo: sentBacks.photoR2Key, clip: sentBacks.clipR2Key })
    .from(sentBacks)
    .where(and(mine(ownerId), eq(sentBacks.id, id)));
  if (!row) return null;
  await db
    .update(sentBacks)
    .set({ deletedAt: now, photoR2Key: null, clipR2Key: null, storyText: null, transcript: null })
    .where(eq(sentBacks.id, id));
  await db.delete(sentBackReactions).where(eq(sentBackReactions.sentBackId, id));
  const keys = row.photo ? [row.photo, row.photo.replace(/display\.jpg$/, "thumb.jpg")] : [];
  return row.clip ? [...keys, row.clip] : keys;
}

// ---- The Journal card (2.8) ---------------------------------------------------------------------

export type SentBackNotice = {
  /** The sunsets this card covers (one friend, one day), newest first. */
  ids: string[];
  name: string;
  count: number;
  /** The newest one, for the photo and See it. */
  newest: { id: string; entryId: string | null };
  sentAt: Date;
};

/** "Steve sent you a sunset" / "Steve sent you 3 sunsets". */
export function sentBackHeadline(name: string, count: number): string {
  return count === 1 ? `${name} sent you a sunset` : `${name} sent you ${count} sunsets`;
}

/** Where See it goes: From your friends for the sunset it replied to, or the sunset itself once that's deleted. */
export function sentBackPath(sentBack: { id: string; entryId: string | null }): string {
  return sentBack.entryId ? `/journal/${sentBack.entryId}/afterglow#sent-${sentBack.id}` : `/account/sent-to-you/${sentBack.id}`;
}

const dayKey = (at: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);

/**
 * The open cards: sunsets not opened yet and not closed with ×, one card per friend per day (in the
 * owner's time zone), newest first.
 */
export async function listSentBackNotices(db: Db, ownerId: string, timeZone = "UTC"): Promise<SentBackNotice[]> {
  const rows = await db
    .select({ id: sentBacks.id, visitorId: sentBacks.visitorId, name: sentBacks.name, sentAt: sentBacks.sentAt, entryId: sentBacks.entryId })
    .from(sentBacks)
    .where(and(mine(ownerId), isNull(sentBacks.seenAt), isNull(sentBacks.noticeClosedAt)))
    .orderBy(desc(sentBacks.sentAt));
  const cards = new Map<string, SentBackNotice>();
  for (const row of rows) {
    const key = `${row.visitorId}:${dayKey(row.sentAt!, timeZone)}`;
    const card = cards.get(key);
    if (card) {
      card.ids.push(row.id);
      card.count++;
    } else {
      cards.set(key, { ids: [row.id], name: row.name?.trim() || "A friend", count: 1, newest: { id: row.id, entryId: row.entryId }, sentAt: row.sentAt! });
    }
  }
  return [...cards.values()];
}

/** × on the card: it goes, and the sunsets stay new in Sent to you. */
export async function closeSentBackNotice(db: Db, ownerId: string, ids: string[], now = new Date()): Promise<boolean> {
  if (!ids.length) return false;
  const rows = await db
    .update(sentBacks)
    .set({ noticeClosedAt: now })
    .where(and(mine(ownerId), inArray(sentBacks.id, ids), isNull(sentBacks.noticeClosedAt)))
    .returning({ id: sentBacks.id });
  return rows.length > 0;
}

// ---- The email (2.11) -------------------------------------------------------------------------

/** Owners with sunsets sent back that haven't been emailed about, and no such email in the last day. */
export async function sentBackEmailsDue(db: Db, now: Date, settleMs: number): Promise<string[]> {
  const until = new Date(now.getTime() - settleMs);
  const rows = await db
    .selectDistinct({ ownerId: sentBacks.ownerUserId })
    .from(sentBacks)
    .where(and(isNotNull(sentBacks.sentAt), lte(sentBacks.sentAt, until), isNull(sentBacks.deletedAt), isNull(sentBacks.emailedAt)));
  const due: string[] = [];
  for (const { ownerId } of rows) {
    const [recent] = await db
      .select({ n: count() })
      .from(sentBacks)
      .where(and(eq(sentBacks.ownerUserId, ownerId), gte(sentBacks.emailedAt, new Date(now.getTime() - DAY_MS))));
    if (!recent?.n) due.push(ownerId);
  }
  return due;
}

/** What one owner's email covers: everything sent and not yet emailed about, newest first. */
export async function sentBacksToEmail(db: Db, ownerId: string, now: Date, settleMs: number) {
  return db
    .select({
      id: sentBacks.id,
      name: sentBacks.name,
      storyText: sentBacks.storyText,
      transcript: sentBacks.transcript,
      entryId: sentBacks.entryId,
      entryTitle: entries.title,
    })
    .from(sentBacks)
    .leftJoin(entries, eq(entries.id, sentBacks.entryId))
    .where(
      and(
        eq(sentBacks.ownerUserId, ownerId),
        isNotNull(sentBacks.sentAt),
        lte(sentBacks.sentAt, new Date(now.getTime() - settleMs)),
        isNull(sentBacks.deletedAt),
        isNull(sentBacks.emailedAt),
      ),
    )
    .orderBy(desc(sentBacks.sentAt));
}

/** After the email went (or the owner turned these emails off): don't email about these again. */
export async function markSentBacksEmailed(db: Db, ids: string[], now = new Date()): Promise<void> {
  if (!ids.length) return;
  await db.update(sentBacks).set({ emailedAt: now }).where(inArray(sentBacks.id, ids));
}

/** "Steve", "Steve and Maria", "Steve, Maria and 2 more": the friends in one email, newest first. */
export function friendNames(names: string[]): string {
  const unique = [...new Set(names)];
  if (unique.length === 1) return unique[0];
  if (unique.length === 2) return `${unique[0]} and ${unique[1]}`;
  return `${unique[0]}, ${unique[1]} and ${unique.length - 2} more`;
}

/** The email's headline: "Steve sent you a sunset", "Steve sent you 3 sunsets", "Steve and Maria sent you 2 sunsets". */
export function sentBackEmailHeadline(names: string[]): string {
  const who = friendNames(names);
  return names.length === 1 ? `${who} sent you a sunset` : `${who} sent you ${names.length} sunsets`;
}


/** The story's first line, short enough for an email. */
export function firstLine(text: string | null): string | null {
  const line = text?.split(/\n/).map((l) => l.trim()).find(Boolean);
  if (!line) return null;
  return line.length > 140 ? `${line.slice(0, 139).trimEnd()}\u2026` : line;
}

/**
 * The hourly job's part for sunsets sent back (2.11): one email a day for each owner, covering
 * everything that came since the last one. Owners who turned the friend emails off aren't emailed,
 * and what came meanwhile is never emailed later.
 */
export async function sendSentBackEmails(
  db: Db,
  options: {
    now?: Date;
    origin: string;
    secret: string;
    send: (message: EmailMessage) => Promise<void>;
    onSent?: (userId: string, sunsets: number) => Promise<void>;
  },
): Promise<{ sent: number; failed: number }> {
  const now = options.now ?? new Date();
  const result = { sent: 0, failed: 0 };
  for (const ownerId of await sentBackEmailsDue(db, now, SETTLE_MS)) {
    try {
      const items = await sentBacksToEmail(db, ownerId, now, SETTLE_MS);
      if (!items.length) continue;
      const [owner] = await db
        .select({ email: users.email, on: users.friendEmails, disabledAt: users.disabledAt })
        .from(users)
        .where(eq(users.id, ownerId));
      if (owner?.on && !owner.disabledAt) {
        const newest = items[0];
        const names = items.map((i) => i.name?.trim() || "A friend");
        await options.send(
          sentBackEmail(owner.email, {
            headline: sentBackEmailHeadline(names),
            imageUrl: await sentBackPhotoUrl(options.origin, options.secret, newest.id),
            firstLine: firstLine(newest.storyText ?? newest.transcript),
            inReplyTo: newest.entryId ? (newest.entryTitle ?? null) : null,
            action: items.length === 1 ? `See ${names[0]}'s sunset` : "See your sunsets",
            url: `${options.origin}${items.length === 1 ? sentBackPath(newest) : "/account/sent-to-you"}`,
            offUrl: await friendEmailsOffUrl(options.origin, options.secret, ownerId),
          }),
        );
        result.sent++;
        await options.onSent?.(ownerId, items.length);
      }
      await markSentBacksEmailed(db, items.map((i) => i.id), now);
    } catch (error) {
      // One bad address shouldn't stop everyone else's email; it's tried again next hour.
      console.error(`Couldn't send the sent-back email to ${ownerId}:`, error);
      result.failed++;
    }
  }
  return result;
}

// ---- Keeping it (Build Spec 1.4, step 7) --------------------------------------------------------

/**
 * Save it to my Journal, on the Sent screen: only the friend who sent it (their visitor cookie) can
 * keep it, and only once. Returns whether they may.
 */
export async function canKeepSentBack(db: Db, id: string, visitorId: string | null): Promise<boolean> {
  if (!visitorId) return false;
  const [row] = await db
    .select({ id: sentBacks.id })
    .from(sentBacks)
    .where(and(eq(sentBacks.id, id), eq(sentBacks.visitorId, visitorId), isNotNull(sentBacks.sentAt), isNull(sentBacks.savedEntryId), isNotNull(sentBacks.photoR2Key)));
  return Boolean(row);
}

export type KeepBucket = Pick<R2Bucket, "get" | "put" | "delete">;

/**
 * After sign-in: the friend's first entry, made from the sunset they sent (photo, story,
 * recording), labelled Sunrise or Sunset from when it was taken (or Sunset with no time). The
 * caller then scores it like any new sunset; it gets its title when it's first opened. Returns the
 * new entry's id, or null if it's gone or already kept. Louise's copy is untouched.
 */
export async function keepSentBack(db: Db, bucket: KeepBucket, userId: string, id: string): Promise<string | null> {
  const [row] = await db
    .select()
    .from(sentBacks)
    .where(and(eq(sentBacks.id, id), isNotNull(sentBacks.sentAt), isNull(sentBacks.savedEntryId)));
  if (!row?.photoR2Key || row.ownerUserId === userId) return null;
  const entryId = crypto.randomUUID();
  const written: string[] = [];
  const copy = async (from: string, to: string) => {
    const object = await bucket.get(from);
    if (!object) return false;
    await bucket.put(to, await object.arrayBuffer(), { httpMetadata: object.httpMetadata });
    written.push(to);
    return true;
  };
  try {
    if (!(await copy(row.photoR2Key, photoKey(userId, entryId, "display")))) return null;
    await copy(row.photoR2Key.replace(/display\.jpg$/, "thumb.jpg"), photoKey(userId, entryId, "thumb"));
    const sky = autoSkyMoment(row.takenAt, null, row.timeZone);
    await createEntry(db, userId, entryId, {
      story: row.storyText,
      takenAt: row.takenAt,
      location: null,
      timeZone: row.timeZone,
      photoWidth: row.photoWidth ?? 1,
      photoHeight: row.photoHeight ?? 1,
      skyMoment: sky.moment,
      skyMomentSource: sky.source,
    });
    if (row.clipR2Key && row.clipContentType && row.clipDurationMs != null && row.clipSizeBytes != null) {
      const clipId = crypto.randomUUID();
      const key = clipKey(userId, entryId, clipId, row.clipR2Key.slice(row.clipR2Key.lastIndexOf(".") + 1));
      if (await copy(row.clipR2Key, key)) {
        await db.insert(storyClips).values({
          id: clipId,
          entryId,
          userId,
          r2Key: key,
          contentType: row.clipContentType,
          durationMs: row.clipDurationMs,
          sizeBytes: row.clipSizeBytes,
          transcript: row.transcript,
        });
      }
    }
    const kept = await db
      .update(sentBacks)
      .set({ savedEntryId: entryId })
      .where(and(eq(sentBacks.id, id), isNull(sentBacks.savedEntryId)))
      .returning({ id: sentBacks.id });
    if (!kept.length) throw new Error("Already kept");
    return entryId;
  } catch (error) {
    // Kept meanwhile (another tab), or it failed partway: leave nothing behind.
    await db.delete(entries).where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
    await Promise.all(written.map((key) => bucket.delete(key)));
    if (error instanceof Error && error.message === "Already kept") return null;
    throw error;
  }
}

/**
 * On the friend's kept entry: the owner's reactions to it ("Louise loved it"), and who they are.
 * Null when the entry wasn't kept from a sunset sent back.
 */
export async function reactionsOnKept(db: Db, userId: string, entryId: string): Promise<{ ownerName: string; reactions: ReactionKind[] } | null> {
  const [row] = await db
    .select({ id: sentBacks.id, ownerName: users.name })
    .from(sentBacks)
    .innerJoin(entries, eq(entries.id, sentBacks.savedEntryId))
    .innerJoin(users, eq(users.id, sentBacks.ownerUserId))
    .where(and(eq(sentBacks.savedEntryId, entryId), eq(entries.userId, userId), isNull(sentBacks.deletedAt)));
  if (!row) return null;
  const kinds = await db.select({ kind: sentBackReactions.kind }).from(sentBackReactions).where(eq(sentBackReactions.sentBackId, row.id));
  return { ownerName: row.ownerName.trim() || "Your friend", reactions: REACTION_KINDS.filter((k) => kinds.some((x) => x.kind === k)) };
}
