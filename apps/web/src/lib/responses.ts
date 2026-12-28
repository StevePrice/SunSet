// Knowing when someone responds (MVP PRD 6.9b, decided December 26, 2026; designs K6 to K8).
//
// Nothing extra is stored when a friend reacts or writes back: what's new is worked out from the
// reactions, notes and additions themselves, against when the owner last opened that sunset
// (`entries.responses_seen_at`, or `share_sets.replies_seen_at` for a set). So a reaction a friend
// takes back stops counting at once, and a deleted sunset takes its notices with it.
// - The Journal card for a sunset shows until the owner opens it, or closes the card with ×.
// - The "New reaction" tag, and the dot on the Journal tab, show until the owner opens it.
// The daily email (response-emails.ts) reads the same responses.
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { entries, reactionNotes, reactions, reactionVisitors, shares, storyAdditions } from "@/db/schema";
import type { Db } from "@/lib/db";
import type { ReactionKind } from "@/lib/reaction-input";
import { afterSeen, windowed, type ResponseWindow } from "@/lib/response-window";
import { newExploreReactions } from "@/lib/explore";
import { newSetReplies } from "@/lib/share-sets";
import type { Responder, Thing } from "@/lib/response-notice-text";
import type { SkyMoment } from "@/lib/sky-moment";

/** One row per response: who, what, and when it came in. */
export type ResponseRow = { targetId: string; visitorId: string; name: string | null; at: Date } & (
  | { what: "reaction"; kind: ReactionKind }
  | { what: "note" | "added" }
);

export type ResponseNotice = {
  /** Where "See it" goes, and what the card's × closes. */
  target:
    | { kind: "entry"; entryId: string }
    | { kind: "set"; setId: string; personName: string }
    // Reactions from Explore (PRD 6.14): how many people, never who. Never emailed.
    | { kind: "explore"; entryId: string; postId: string };
  /** The photo on the card and in the email. */
  photoEntryId: string;
  /** The live share link the email's photo comes from (the owner's photos are private), if any. */
  photoPath: string | null;
  title: string | null;
  takenAt: Date;
  timeZone: string | null;
  thing: Thing;
  /** In the order they first responded. */
  responders: Responder[];
  latestAt: Date;
  /** False once closed with × (until something newer comes in). */
  cardOpen: boolean;
};

export type { ResponseWindow };

/** The owner's new responses on single sunsets, oldest first. */
async function newEntryResponses(db: Db, userId: string, window: ResponseWindow): Promise<ResponseRow[]> {
  const owned = eq(entries.userId, userId);
  const [reactionRows, noteRows, additionRows] = await Promise.all([
    db
      .select({ targetId: reactions.entryId, visitorId: reactions.visitorId, name: reactionVisitors.name, at: reactions.createdAt, kind: reactions.kind })
      .from(reactions)
      .innerJoin(entries, eq(entries.id, reactions.entryId))
      .innerJoin(reactionVisitors, eq(reactionVisitors.id, reactions.visitorId))
      .where(and(owned, afterSeen(reactions.createdAt, entries.responsesSeenAt), ...windowed(reactions.createdAt, window))),
    db
      .select({ targetId: reactionNotes.entryId, visitorId: reactionNotes.visitorId, name: reactionVisitors.name, at: reactionNotes.updatedAt })
      .from(reactionNotes)
      .innerJoin(entries, eq(entries.id, reactionNotes.entryId))
      .innerJoin(reactionVisitors, eq(reactionVisitors.id, reactionNotes.visitorId))
      .where(and(owned, afterSeen(reactionNotes.updatedAt, entries.responsesSeenAt), ...windowed(reactionNotes.updatedAt, window))),
    db
      .select({ targetId: storyAdditions.entryId, visitorId: storyAdditions.visitorId, name: reactionVisitors.name, at: storyAdditions.sentAt })
      .from(storyAdditions)
      .innerJoin(entries, eq(entries.id, storyAdditions.entryId))
      .innerJoin(reactionVisitors, eq(reactionVisitors.id, storyAdditions.visitorId))
      .where(
        and(
          owned,
          isNotNull(storyAdditions.sentAt),
          afterSeen(storyAdditions.sentAt, entries.responsesSeenAt),
          ...windowed(storyAdditions.sentAt, window),
        ),
      ),
  ]);
  return [
    ...reactionRows.map((r) => ({ ...r, what: "reaction" as const, kind: r.kind as ReactionKind })),
    ...noteRows.map((r) => ({ ...r, what: "note" as const })),
    ...additionRows.map((r) => ({ ...r, at: r.at!, what: "added" as const })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** One responder per friend, in the order they first responded. */
export function groupResponders(rows: ResponseRow[]): Responder[] {
  const byVisitor = new Map<string, Responder>();
  for (const row of rows) {
    let r = byVisitor.get(row.visitorId);
    if (!r) byVisitor.set(row.visitorId, (r = { name: row.name, kinds: [], added: false, noted: false }));
    if (row.what === "reaction") {
      if (!r.kinds.includes(row.kind)) r.kinds.push(row.kind);
    } else if (row.what === "added") r.added = true;
    else r.noted = true;
  }
  return [...byVisitor.values()];
}

const latest = (rows: ResponseRow[]) => new Date(Math.max(...rows.map((r) => r.at.getTime())));

/** Rows grouped by what they answer, keeping the oldest-first order inside each group. */
function byTarget(rows: ResponseRow[]): Map<string, ResponseRow[]> {
  const groups = new Map<string, ResponseRow[]>();
  for (const row of rows) groups.set(row.targetId, [...(groups.get(row.targetId) ?? []), row]);
  return groups;
}

/**
 * Every sunset and set with new responses, newest first (the Journal cards and the daily email).
 * Explore reactions are in the Journal only (`explore: false` for the email, PRD 6.14).
 */
export async function listResponseNotices(
  db: Db,
  userId: string,
  window: ResponseWindow = {},
  options: { explore?: boolean } = {},
): Promise<ResponseNotice[]> {
  const [entryRows, sets, exploreRows] = await Promise.all([
    newEntryResponses(db, userId, window),
    newSetReplies(db, userId, window),
    options.explore === false ? [] : newExploreReactions(db, userId),
  ]);
  const entryGroups = byTarget(entryRows);
  const exploreGroups = new Map<string, typeof exploreRows>();
  for (const row of exploreRows) exploreGroups.set(row.entryId, [...(exploreGroups.get(row.entryId) ?? []), row]);
  const ids = [...new Set([...entryGroups.keys(), ...exploreGroups.keys()])];
  const info = ids.length
    ? await db
        .select({
          id: entries.id,
          title: entries.title,
          takenAt: entries.takenAt,
          timeZone: entries.timeZone,
          skyMoment: entries.skyMoment,
          closedAt: entries.responseCardClosedAt,
          shareId: shares.id,
        })
        .from(entries)
        .leftJoin(shares, eq(shares.entryId, entries.id))
        .where(and(eq(entries.userId, userId), inArray(entries.id, ids)))
    : [];

  const notices: ResponseNotice[] = [];
  for (const entry of info) {
    const rows = exploreGroups.get(entry.id);
    if (!rows) continue;
    // One responder per person, with no name: the card says how many people, never who.
    const byPerson = new Map<string, Responder>();
    for (const row of rows) {
      const r = byPerson.get(row.userId) ?? { name: null, kinds: [], added: false, noted: false };
      if (!r.kinds.includes(row.kind)) r.kinds.push(row.kind);
      byPerson.set(row.userId, r);
    }
    const latestAt = new Date(Math.max(...rows.map((r) => r.at.getTime())));
    notices.push({
      target: { kind: "explore", entryId: entry.id, postId: rows[0].postId },
      photoEntryId: entry.id,
      photoPath: null,
      title: entry.title,
      takenAt: entry.takenAt,
      timeZone: entry.timeZone,
      thing: (entry.skyMoment as SkyMoment) === "sunrise" ? "sunrise" : "sunset",
      responders: [...byPerson.values()],
      latestAt,
      cardOpen: !rows[0].closedAt || latestAt > rows[0].closedAt,
    });
  }

  for (const entry of info) {
    const rows = entryGroups.get(entry.id);
    if (!rows) continue;
    const latestAt = latest(rows);
    notices.push({
      target: { kind: "entry", entryId: entry.id },
      photoEntryId: entry.id,
      photoPath: entry.shareId ? `/s/${entry.shareId}/photo` : null,
      title: entry.title,
      takenAt: entry.takenAt,
      timeZone: entry.timeZone,
      thing: (entry.skyMoment as SkyMoment) === "sunrise" ? "sunrise" : "sunset",
      responders: groupResponders(rows),
      latestAt,
      cardOpen: !entry.closedAt || latestAt > entry.closedAt,
    });
  }

  for (const set of sets) {
    const latestAt = latest(set.rows);
    notices.push({
      target: { kind: "set", setId: set.id, personName: set.personName },
      photoEntryId: set.firstEntryId,
      photoPath: set.live ? `/s/set/${set.id}/photo/${set.firstEntryId}` : null,
      title: `Sunsets with ${set.personName}`,
      takenAt: set.firstTakenAt,
      timeZone: set.firstTimeZone,
      thing: "sunsets",
      responders: groupResponders(set.rows),
      latestAt,
      cardOpen: !set.closedAt || latestAt > set.closedAt,
    });
  }
  return notices.sort((a, b) => b.latestAt.getTime() - a.latestAt.getTime());
}

/** Where See it and the email's button go: From your friends, or Sunsets with [Name] for a set. */
export function noticePath(notice: Pick<ResponseNotice, "target">): string {
  const { target } = notice;
  if (target.kind === "entry") return `/journal/${target.entryId}/afterglow`;
  // Explore reactions: the sunset's page, where "On Explore" shows them (K5).
  if (target.kind === "explore") return `/journal/${target.entryId}`;
  return `/journal/people/${encodeURIComponent(target.personName)}`;
}

/** The tag in the Journal: each sunset with new responses, and what they were. */
export function responseTags(notices: ResponseNotice[]): Map<string, Responder[]> {
  const tags = new Map<string, Responder[]>();
  for (const n of notices) if (n.target.kind !== "set") tags.set(n.target.entryId, [...(tags.get(n.target.entryId) ?? []), ...n.responders]);
  return tags;
}

/** The dot on the Journal tab: anything new at all. */
export async function hasNewResponses(db: Db, userId: string): Promise<boolean> {
  return (await listResponseNotices(db, userId)).length > 0;
}

/** Opening a sunset (Entry Detail or From your friends) sees everything on it so far. */
export async function markEntryResponsesSeen(db: Db, userId: string, entryId: string, now = new Date()): Promise<void> {
  await db.update(entries).set({ responsesSeenAt: now }).where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
}

/** × on a sunset's Journal card. The tag stays until the sunset is opened. */
export async function closeEntryResponseCard(db: Db, userId: string, entryId: string, now = new Date()): Promise<void> {
  await db.update(entries).set({ responseCardClosedAt: now }).where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
}
