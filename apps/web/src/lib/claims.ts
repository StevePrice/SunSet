// Claim your sunsets (Phase 4g, Build Spec 1.1–1.2). Someone who's in your sunsets opens their
// personal link (or a set link), starts a Journal, and finds those sunsets already in it, as copies
// that are theirs to keep.
//
// What a link brings (decision 1, as changed November 29): every sunset the same owner shared
// through a personal link for the same name (ignoring capital letters), plus every sunset in a live
// set for that name. Only one owner's links are matched, never other people's, and the person sees
// them all on a check screen and can uncheck any that aren't theirs. Each link is claimed once.
//
// A copy carries the photo, title, date, town, Sunrise or Sunset, the owner's story (read-only),
// the owner's recording only when their voice was included on that person's link, and what the
// person added to the story. Never the exact location (the town's point is kept instead), the
// names, other friends' replies or the score. Copies make no AI calls and are never scored.
import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import {
  copiedClips,
  entries,
  shareRecipients,
  shareSetEntries,
  shareSets,
  shares,
  storyAdditions,
  storyClips,
  users,
} from "@/db/schema";
import { logAdminAction } from "@/lib/admin-log";
import { recordFriendJoined, type FriendNotice } from "@/lib/friend-notices";
import type { Db } from "@/lib/db";
import { photoKey } from "@/lib/entries";
import { MAX_PLACE_DISTANCE_METERS } from "@/lib/places";

/** Carries the link through sign-up (1 day, like the referral cookie). */
export const CLAIM_COOKIE = "ss_claim";
export const CLAIM_COOKIE_MAX_AGE = 24 * 60 * 60;

export type ClaimRef = { kind: "share"; shareId: string; token: string } | { kind: "set"; setId: string };

const ID = /^[0-9A-Za-z]{22}$/;

/** "s.<share id>.<token>" or "set.<set id>": the cookie's value and the photo links' `c`. */
export function formatClaimRef(ref: ClaimRef): string {
  return ref.kind === "share" ? `s.${ref.shareId}.${ref.token}` : `set.${ref.setId}`;
}

export function parseClaimRef(value: unknown): ClaimRef | null {
  if (typeof value !== "string") return null;
  const parts = value.split(".");
  if (parts.length === 3 && parts[0] === "s" && ID.test(parts[1]) && ID.test(parts[2])) return { kind: "share", shareId: parts[1], token: parts[2] };
  if (parts.length === 2 && parts[0] === "set" && ID.test(parts[1])) return { kind: "set", setId: parts[1] };
  return null;
}

/**
 * The cookie: the link, and whether the Journal has already sent the person to the check screen
 * once ("~o"), so leaving it without deciding doesn't keep bringing them back.
 */
export function claimCookieValue(ref: ClaimRef, offered = false): string {
  return `${formatClaimRef(ref)}${offered ? "~o" : ""}`;
}

export function parseClaimCookie(value: unknown): { ref: ClaimRef; offered: boolean } | null {
  if (typeof value !== "string") return null;
  const offered = value.endsWith("~o");
  const ref = parseClaimRef(offered ? value.slice(0, -2) : value);
  return ref && { ref, offered };
}

export type ClaimItem = {
  entryId: string;
  title: string | null;
  story: string | null;
  takenAt: Date;
  timeZone: string | null;
  skyMoment: string;
  photoWidth: number;
  photoHeight: number;
  /** The personal links that bring it, and the sets. */
  recipientIds: string[];
  setIds: string[];
  /** The owner's voice was included on one of those links. */
  includeVoice: boolean;
  /** Where the person may have added to the story: their visitor on each personal link. */
  visitors: { shareId: string; visitorId: string }[];
};

export type Claimable = { ownerId: string; ownerName: string; personName: string; items: ClaimItem[] };

/** Who the link is for and whose sunsets it brings, if it's still live. */
async function linkOwner(db: Db, ref: ClaimRef): Promise<{ ownerId: string; personName: string } | null> {
  if (ref.kind === "share") {
    const [row] = await db
      .select({ ownerId: shares.userId, personName: shareRecipients.name })
      .from(shareRecipients)
      .innerJoin(shares, eq(shares.id, shareRecipients.shareId))
      .where(and(eq(shares.id, ref.shareId), eq(shareRecipients.token, ref.token)));
    return row ?? null;
  }
  const [row] = await db
    .select({ ownerId: shareSets.userId, personName: shareSets.personName })
    .from(shareSets)
    .where(and(eq(shareSets.id, ref.setId), isNull(shareSets.stoppedAt)));
  return row ?? null;
}

/**
 * The sunsets this link brings that haven't been claimed yet, newest first. `userId` is the person
 * signed in, if anyone: the owner gets nothing, and sunsets they already have are left out. Null
 * when the link isn't live any more.
 */
export async function findClaimable(db: Db, ref: ClaimRef, userId: string | null): Promise<Claimable | null> {
  const link = await linkOwner(db, ref);
  if (!link || link.ownerId === userId) return null;
  const { ownerId, personName } = link;
  const sameName = (column: typeof shareRecipients.name | typeof shareSets.personName) => sql`lower(${column}) = lower(${personName})`;

  const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, ownerId));
  const personal = await db
    .select({
      recipientId: shareRecipients.id,
      shareId: shares.id,
      entryId: shares.entryId,
      shareTimeZone: shares.timeZone,
      includeVoice: shareRecipients.includeVoice,
      visitorId: shareRecipients.visitorId,
    })
    .from(shareRecipients)
    .innerJoin(shares, eq(shares.id, shareRecipients.shareId))
    .where(and(eq(shares.userId, ownerId), sameName(shareRecipients.name), isNull(shareRecipients.claimedUserId)));
  const inSets = await db
    .select({ setId: shareSets.id, entryId: shareSetEntries.entryId, setTimeZone: shareSets.timeZone, includeVoice: shareSets.includeVoice })
    .from(shareSets)
    .innerJoin(shareSetEntries, eq(shareSetEntries.setId, shareSets.id))
    .where(and(eq(shareSets.userId, ownerId), sameName(shareSets.personName), isNull(shareSets.stoppedAt), isNull(shareSets.claimedUserId)));

  const byEntry = new Map<string, Omit<ClaimItem, "title" | "story" | "takenAt" | "timeZone" | "skyMoment" | "photoWidth" | "photoHeight"> & { fallbackZone: string }>();
  const itemFor = (entryId: string, fallbackZone: string) => {
    let item = byEntry.get(entryId);
    if (!item) {
      item = { entryId, recipientIds: [], setIds: [], includeVoice: false, visitors: [], fallbackZone };
      byEntry.set(entryId, item);
    }
    return item;
  };
  for (const row of personal) {
    const item = itemFor(row.entryId, row.shareTimeZone);
    item.recipientIds.push(row.recipientId);
    item.includeVoice ||= row.includeVoice;
    if (row.visitorId) item.visitors.push({ shareId: row.shareId, visitorId: row.visitorId });
  }
  for (const row of inSets) {
    const item = itemFor(row.entryId, row.setTimeZone);
    item.setIds.push(row.setId);
    item.includeVoice ||= row.includeVoice;
  }

  const ids = [...byEntry.keys()];
  if (!ids.length) return { ownerId, ownerName: owner?.name.trim() ?? "", personName, items: [] };
  const already = userId
    ? new Set(
        (
          await db
            .select({ from: entries.copiedFromEntryId })
            .from(entries)
            .where(and(eq(entries.userId, userId), inArray(entries.copiedFromEntryId, ids)))
        ).map((r) => r.from),
      )
    : new Set<string | null>();
  const rows = await db
    .select({
      id: entries.id,
      title: entries.title,
      story: entries.story,
      takenAt: entries.takenAt,
      timeZone: entries.timeZone,
      skyMoment: entries.skyMoment,
      photoWidth: entries.photoWidth,
      photoHeight: entries.photoHeight,
    })
    .from(entries)
    // A copy shared on isn't brought along: only the owner's own sunsets.
    .where(and(inArray(entries.id, ids), eq(entries.userId, ownerId), isNull(entries.copiedAt)))
    .orderBy(desc(entries.takenAt), desc(entries.createdAt));
  const items = rows.flatMap((row) => {
    if (already.has(row.id)) return [];
    const { fallbackZone, ...links } = byEntry.get(row.id)!;
    return [{ ...links, ...row, entryId: row.id, timeZone: row.timeZone ?? fallbackZone }];
  });
  return { ownerId, ownerName: owner?.name.trim() ?? "", personName, items };
}

/** The bucket calls a claim needs; a fake in the tests. */
export type ClaimBucket = Pick<R2Bucket, "get" | "put" | "delete">;

/** The point of the nearest town, never the owner's exact location (Build Spec 1.2). */
async function townPoint(db: Db, location: { x: number; y: number }): Promise<{ x: number; y: number } | null> {
  const point = sql`ST_SetSRID(ST_MakePoint(${location.x}, ${location.y}), 4326)`;
  const result = await db.execute<{ x: number; y: number; meters: number }>(sql`
    SELECT ST_X(location) AS x, ST_Y(location) AS y, ST_DistanceSphere(location, ${point}) AS meters
    FROM places
    ORDER BY location <-> ${point}
    LIMIT 1
  `);
  const row = result.rows[0];
  return row && Number(row.meters) <= MAX_PLACE_DISTANCE_METERS ? { x: Number(row.x), y: Number(row.y) } : null;
}

const extensionOf = (key: string) => key.slice(key.lastIndexOf(".") + 1) || "audio";

/** Copies one R2 object; false if the original is gone. */
async function copyObject(bucket: ClaimBucket, from: string, to: string): Promise<boolean> {
  const object = await bucket.get(from);
  if (!object) return false;
  await bucket.put(to, await object.arrayBuffer(), { httpMetadata: object.httpMetadata });
  return true;
}

/** Makes the person's copy of one sunset. Returns its id, or null if it couldn't be made. */
async function copyEntry(db: Db, bucket: ClaimBucket, userId: string, claim: Claimable, item: ClaimItem, copiedAt: Date): Promise<string | null> {
  const [source] = await db
    .select()
    .from(entries)
    .where(and(eq(entries.id, item.entryId), eq(entries.userId, claim.ownerId)));
  if (!source) return null;
  const id = crypto.randomUUID();
  const written: string[] = [];
  const copy = async (from: string, to: string) => {
    const ok = await copyObject(bucket, from, to);
    if (ok) written.push(to);
    return ok;
  };

  // The photo first: without it there's no copy.
  if (!(await copy(photoKey(claim.ownerId, source.id, "display"), photoKey(userId, id, "display")))) return null;
  await copy(photoKey(claim.ownerId, source.id, "thumb"), photoKey(userId, id, "thumb"));

  const clips: (typeof copiedClips.$inferInsert)[] = [];
  const copyClip = async (role: "owner" | "added", position: number, clip: { r2Key: string; contentType: string; durationMs: number; sizeBytes: number }) => {
    const clipId = crypto.randomUUID();
    const key = `entries/${userId}/${id}/copied/${clipId}.${extensionOf(clip.r2Key)}`;
    if (await copy(clip.r2Key, key)) {
      clips.push({ id: clipId, entryId: id, userId, role, r2Key: key, contentType: clip.contentType, durationMs: clip.durationMs, sizeBytes: clip.sizeBytes, position });
    }
  };
  if (item.includeVoice) {
    const owned = await db
      .select()
      .from(storyClips)
      .where(and(eq(storyClips.entryId, source.id), eq(storyClips.userId, claim.ownerId)))
      .orderBy(storyClips.createdAt);
    for (const [i, clip] of owned.entries()) await copyClip("owner", i, clip);
  }

  // What they added to the story on their personal link (sent ones only).
  const added = item.visitors.length
    ? await db
        .select()
        .from(storyAdditions)
        .where(
          and(
            eq(storyAdditions.entryId, source.id),
            isNotNull(storyAdditions.sentAt),
            sql`(${storyAdditions.shareId}, ${storyAdditions.visitorId}) in (${sql.join(
              item.visitors.map((v) => sql`(${v.shareId}, ${v.visitorId})`),
              sql`, `,
            )})`,
          ),
        )
        .orderBy(storyAdditions.sentAt)
    : [];
  for (const [i, addition] of added.entries()) {
    if (addition.r2Key && addition.contentType && addition.durationMs != null && addition.sizeBytes != null) {
      await copyClip("added", i, { r2Key: addition.r2Key, contentType: addition.contentType, durationMs: addition.durationMs, sizeBytes: addition.sizeBytes });
    }
  }
  const addedStory = added.map((a) => a.body?.trim()).filter(Boolean).join("\n\n") || null;

  const inserted = await db
    .insert(entries)
    .values({
      id,
      userId,
      title: source.title,
      caption: source.caption,
      takenAt: source.takenAt,
      location: source.location && (await townPoint(db, source.location)),
      placeName: source.placeName,
      timeZone: item.timeZone,
      hasPeople: source.hasPeople,
      peopleCount: source.peopleCount,
      skyMoment: source.skyMoment,
      skyMomentSource: source.skyMomentSource,
      photoWidth: source.photoWidth,
      photoHeight: source.photoHeight,
      copiedAt,
      copiedFromEntryId: source.id,
      sharedByUserId: claim.ownerId,
      sharedByName: claim.ownerName || null,
      sharedStory: source.story,
      addedStory,
    })
    .onConflictDoNothing()
    .returning({ id: entries.id });
  if (!inserted.length) {
    // Already copied (a second tap, or another tab): undo the files.
    await Promise.all(written.map((key) => bucket.delete(key)));
    return null;
  }
  if (clips.length) await db.insert(copiedClips).values(clips);
  return id;
}

/**
 * Copies the checked sunsets into the person's Journal and marks their links claimed. Sunsets left
 * unchecked stay unclaimed, so the right person can still claim them. Returns how many were added.
 */
export async function claimSunsets(
  db: Db,
  bucket: ClaimBucket,
  userId: string,
  ref: ClaimRef,
  entryIds: string[],
): Promise<{ added: number; ownerName: string; offered: number; ownerId: string; notice: FriendNotice | null } | null> {
  const claim = await findClaimable(db, ref, userId);
  if (!claim) return null;
  const wanted = new Set(entryIds);
  const picked = claim.items.filter((item) => wanted.has(item.entryId));
  const copiedAt = new Date();
  let added = 0;
  let firstAdded: string | null = null;
  for (const item of picked) {
    if (await copyEntry(db, bucket, userId, claim, item, copiedAt)) {
      added++;
      firstAdded ??= item.entryId;
    }
  }

  const recipientIds = picked.flatMap((i) => i.recipientIds);
  if (recipientIds.length) {
    await db
      .update(shareRecipients)
      .set({ claimedUserId: userId, claimedAt: copiedAt })
      .where(and(inArray(shareRecipients.id, recipientIds), isNull(shareRecipients.claimedUserId)));
  }
  const setIds = [...new Set(picked.flatMap((i) => i.setIds))];
  if (setIds.length) {
    await db
      .update(shareSets)
      .set({ claimedUserId: userId, claimedAt: copiedAt })
      .where(and(inArray(shareSets.id, setIds), isNull(shareSets.claimedUserId)));
  }
  // Louise is told (Build Spec 1.3, 2.8): a card in her Journal, and the email (the caller sends it).
  const notice = await recordFriendJoined(db, { ownerId: claim.ownerId, friendUserId: userId, personName: claim.personName, count: added, photoEntryId: firstAdded });
  return { added, ownerName: claim.ownerName, offered: claim.items.length, ownerId: claim.ownerId, notice };
}

/** "None of these are mine" (2.4b): copies nothing and lets the team know. */
export async function declineClaim(db: Db, userId: string, ref: ClaimRef): Promise<void> {
  const claim = await findClaimable(db, ref, userId);
  if (!claim) return;
  await logAdminAction(db, {
    adminId: null,
    action: "claim_declined",
    targetUserId: userId,
    details: { ownerId: claim.ownerId, personName: claim.personName, sunsets: claim.items.length },
  });
}

/** The person's claim in the last `withinMs`, for Arrival (2.5): the copies made together, newest first. */
export async function latestClaim(db: Db, userId: string, withinMs: number): Promise<{ ownerName: string | null; added: boolean; ids: string[] } | null> {
  const [last] = await db
    .select({ copiedAt: entries.copiedAt })
    .from(entries)
    .where(and(eq(entries.userId, userId), isNotNull(entries.copiedAt)))
    .orderBy(desc(entries.copiedAt))
    .limit(1);
  if (!last?.copiedAt || last.copiedAt.getTime() < Date.now() - withinMs) return null;
  const rows = await db
    .select({ id: entries.id, sharedByName: entries.sharedByName, addedStory: entries.addedStory })
    .from(entries)
    .where(and(eq(entries.userId, userId), eq(entries.copiedAt, last.copiedAt)))
    .orderBy(desc(entries.takenAt));
  if (!rows.length) return null;
  const withClips = await db
    .select({ entryId: copiedClips.entryId })
    .from(copiedClips)
    .where(and(eq(copiedClips.userId, userId), eq(copiedClips.role, "added"), inArray(copiedClips.entryId, rows.map((r) => r.id))));
  return {
    ownerName: rows[0].sharedByName,
    added: rows.some((r) => r.addedStory) || withClips.length > 0,
    ids: rows.map((r) => r.id),
  };
}

// ---- A copy's recordings (owner-only) ---------------------------------------------------------

export type CopiedClip = typeof copiedClips.$inferSelect;

export function listCopiedClips(db: Db, userId: string, entryId: string): Promise<CopiedClip[]> {
  return db
    .select()
    .from(copiedClips)
    .where(and(eq(copiedClips.entryId, entryId), eq(copiedClips.userId, userId)))
    .orderBy(copiedClips.role, copiedClips.position);
}

export async function getCopiedClip(db: Db, userId: string, clipId: string): Promise<CopiedClip | null> {
  const [row] = await db
    .select()
    .from(copiedClips)
    .where(and(eq(copiedClips.id, clipId), eq(copiedClips.userId, userId)));
  return row ?? null;
}

// ---- Later links (decision 2) -------------------------------------------------------------------

/**
 * Add to my Journal on a normal link, for someone signed in: the sunset the link shows, if they can
 * have a copy (not their own, not already in their Journal, and not itself a copy). The owner and
 * entry, or null.
 */
export async function addableShare(db: Db, shareId: string, userId: string): Promise<{ ownerId: string; ownerName: string; entryId: string; includeVoice: boolean } | null> {
  const [row] = await db
    .select({ ownerId: shares.userId, entryId: shares.entryId, includeVoice: shares.includeVoice, copiedAt: entries.copiedAt, ownerName: users.name })
    .from(shares)
    .innerJoin(entries, eq(entries.id, shares.entryId))
    .innerJoin(users, eq(users.id, shares.userId))
    .where(eq(shares.id, shareId));
  if (!row || row.ownerId === userId || row.copiedAt) return null;
  if (await copyOf(db, row.entryId, userId)) return null;
  return { ownerId: row.ownerId, ownerName: row.ownerName.trim(), entryId: row.entryId, includeVoice: row.includeVoice };
}

async function copyOf(db: Db, entryId: string, userId: string): Promise<string | null> {
  const [have] = await db
    .select({ id: entries.id })
    .from(entries)
    .where(and(eq(entries.userId, userId), eq(entries.copiedFromEntryId, entryId)));
  return have?.id ?? null;
}

/** The person's own copy of the link's sunset, if they already have one (claimed or added). */
export async function sharedCopy(db: Db, shareId: string, userId: string): Promise<string | null> {
  const [row] = await db.select({ entryId: shares.entryId }).from(shares).where(eq(shares.id, shareId));
  return row ? copyOf(db, row.entryId, userId) : null;
}

/**
 * Copies the link's sunset into the person's Journal, the same way a claim does: with the owner's
 * voice only if the link includes it, and what this person added to the story on it (by their
 * visitor on this device). Returns the copy's id, or null.
 */
export async function addSharedSunset(db: Db, bucket: ClaimBucket, userId: string, shareId: string, visitorId: string | null): Promise<string | null> {
  const share = await addableShare(db, shareId, userId);
  if (!share) return null;
  const [source] = await db.select({ timeZone: entries.timeZone }).from(entries).where(eq(entries.id, share.entryId));
  const [link] = await db.select({ timeZone: shares.timeZone }).from(shares).where(eq(shares.id, shareId));
  const claim: Claimable = { ownerId: share.ownerId, ownerName: share.ownerName, personName: "", items: [] };
  const item = {
    entryId: share.entryId,
    timeZone: source?.timeZone ?? link?.timeZone ?? null,
    includeVoice: share.includeVoice,
    visitors: visitorId ? [{ shareId, visitorId }] : [],
  } as ClaimItem;
  return copyEntry(db, bucket, userId, claim, item, new Date());
}
