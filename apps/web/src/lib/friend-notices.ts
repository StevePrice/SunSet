// Louise is told (Phase 4g, Build Spec 1.3, 1.5, 2.8, 2.9): when someone starts a Journal with her
// sunsets, she gets a card at the top of her Journal ("Steve started a Journal with 8 of your
// sunsets together."), one email unless she turned the friend emails off, and "Steve saved it" on
// each of those sunsets. The words never guess anyone's pronouns: the app doesn't know them.
import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { entries, friendNotices, shares, users } from "@/db/schema";
import { logAdminAction } from "@/lib/admin-log";
import type { Db } from "@/lib/db";
import { friendJoinedEmail, type EmailMessage } from "@/lib/email";
import { newShareId } from "@/lib/shares";
import { friendEmailsOffUrl } from "@/lib/signed-links";

// The first name on the account, as the person typed it on Welcome or You ("Mary Ann" stays whole).
const firstWord = (name: string) => name.trim().replace(/\s+/g, " ");

/** "Steve started a Journal with 8 of your sunsets together." / "… with your sunset." */
export function friendJoinedHeadline(friendName: string, count: number, thing: "sunset" | "sunrise" = "sunset"): string {
  return count === 1 ? `${friendName} started a Journal with your ${thing}.` : `${friendName} started a Journal with ${count} of your sunsets together.`;
}

export type FriendNotice = {
  id: string;
  friendName: string;
  personName: string;
  count: number;
  photoEntryId: string | null;
  createdAt: Date;
};

/** After a claim: the owner's notice. Returns it, or null when nothing was copied. */
export async function recordFriendJoined(
  db: Db,
  input: { ownerId: string; friendUserId: string; personName: string; count: number; photoEntryId: string | null },
): Promise<FriendNotice | null> {
  if (input.count < 1) return null;
  const [friend] = await db.select({ name: users.name }).from(users).where(eq(users.id, input.friendUserId));
  // The name on the new account, or the name Louise used if there's none yet.
  const friendName = firstWord(friend?.name ?? "") || input.personName;
  const [row] = await db
    .insert(friendNotices)
    .values({ id: newShareId(), userId: input.ownerId, kind: "friend_joined", ...input, friendName })
    .returning();
  return { id: row.id, friendName, personName: row.personName, count: row.count, photoEntryId: row.photoEntryId, createdAt: row.createdAt };
}

/** The open cards, newest first. */
export async function listFriendNotices(db: Db, ownerId: string): Promise<FriendNotice[]> {
  return db
    .select({
      id: friendNotices.id,
      friendName: friendNotices.friendName,
      personName: friendNotices.personName,
      count: friendNotices.count,
      photoEntryId: friendNotices.photoEntryId,
      createdAt: friendNotices.createdAt,
    })
    .from(friendNotices)
    .where(and(eq(friendNotices.userId, ownerId), isNull(friendNotices.dismissedAt)))
    .orderBy(desc(friendNotices.createdAt));
}

/** × on the card. */
export async function dismissFriendNotice(db: Db, ownerId: string, id: string, now = new Date()): Promise<boolean> {
  const rows = await db
    .update(friendNotices)
    .set({ dismissedAt: now })
    .where(and(eq(friendNotices.id, id), eq(friendNotices.userId, ownerId), isNull(friendNotices.dismissedAt)))
    .returning({ id: friendNotices.id });
  return rows.length > 0;
}

/**
 * "Not Steve?" (decision 4): the card goes and the team is told in the admin activity log. Nothing
 * is taken back: the copies belong to whoever joined, and Louise can stop sharing her links.
 */
export async function notThem(db: Db, ownerId: string, id: string, now = new Date()): Promise<boolean> {
  const [row] = await db
    .update(friendNotices)
    .set({ dismissedAt: now, notThemAt: now })
    .where(and(eq(friendNotices.id, id), eq(friendNotices.userId, ownerId), isNull(friendNotices.notThemAt)))
    .returning();
  if (!row) return false;
  await logAdminAction(db, {
    adminId: null,
    action: "claim_not_them",
    targetUserId: ownerId,
    details: { friendUserId: row.friendUserId, personName: row.personName, sunsets: row.count },
  });
  return true;
}

/** Who saved each of the owner's sunsets to their own Journal (copies), by first name, in the order they joined. */
export async function savedBy(db: Db, ownerId: string, entryIds?: string[]): Promise<Map<string, string[]>> {
  const rows = await db
    .select({ entryId: entries.copiedFromEntryId, name: users.name })
    .from(entries)
    .innerJoin(users, eq(users.id, entries.userId))
    .where(
      and(
        eq(entries.sharedByUserId, ownerId),
        isNotNull(entries.copiedFromEntryId),
        ...(entryIds ? [inArray(entries.copiedFromEntryId, entryIds.length ? entryIds : [""])] : []),
      ),
    )
    .orderBy(entries.createdAt);
  const map = new Map<string, string[]>();
  for (const row of rows) {
    const name = firstWord(row.name);
    if (!row.entryId || !name) continue;
    map.set(row.entryId, [...new Set([...(map.get(row.entryId) ?? []), name])]);
  }
  return map;
}

/** "Steve saved it", "Steve and Maria saved it", "3 people saved it": for the Journal's status line. */
export function savedLine(names: string[]): string | null {
  if (!names.length) return null;
  if (names.length === 1) return `${names[0]} saved it`;
  if (names.length === 2) return `${names[0]} and ${names[1]} saved it`;
  return `${names.length} people saved it`;
}

/** The email to the owner, or null when they turned the friend emails off (or the account is gone). */
export async function buildFriendJoinedEmail(
  db: Db,
  ownerId: string,
  notice: FriendNotice,
  origin: string,
  secret: string,
): Promise<EmailMessage | null> {
  const [owner] = await db
    .select({ email: users.email, friendEmails: users.friendEmails, disabledAt: users.disabledAt })
    .from(users)
    .where(eq(users.id, ownerId));
  if (!owner || !owner.friendEmails || owner.disabledAt) return null;
  // The owner's photos are private: the picture comes from the sunset's live share link, if any.
  const [share] = notice.photoEntryId
    ? await db.select({ id: shares.id }).from(shares).where(eq(shares.entryId, notice.photoEntryId))
    : [];
  return friendJoinedEmail(owner.email, {
    headline: friendJoinedHeadline(notice.friendName, notice.count),
    subject: `${notice.friendName} started a Journal with your sunsets`,
    imageUrl: share ? `${origin}/s/${share.id}/photo` : null,
    url: `${origin}/journal/people/${encodeURIComponent(notice.personName)}`,
    offUrl: await friendEmailsOffUrl(origin, secret, ownerId),
  });
}

/** You → Settings, and Turn off these emails. */
export async function setFriendEmails(db: Db, userId: string, on: boolean): Promise<void> {
  await db.update(users).set({ friendEmails: on }).where(eq(users.id, userId));
}

export async function getFriendEmails(db: Db, userId: string): Promise<boolean> {
  const [row] = await db.select({ on: users.friendEmails }).from(users).where(eq(users.id, userId));
  return row?.on ?? true;
}
