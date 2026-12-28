// Explore (MVP PRD 6.14; plan in sunset-soul-plan-explore.md; designs K1 to K5, K10 to K12, K16).
// The only module that reads or writes Explore posts and Explore reactions.
//
// - Posting is the owner's: every function that changes a post takes the owner's id and scopes to
//   their sunsets, like entries.ts. Copies of a friend's sunset can't be posted.
// - Looking is for anyone signed in: only live posts, and only what a post shows (photo, title,
//   date, first name, town, and the story when the owner chose to include it). Never the exact
//   location, names in the photo, recordings, level or score.
// - Reactions show how many, never who, to everyone (the owner too).
import { SCORER_VERSION } from "@sunset/scoring";
import { and, count, desc, eq, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import { entries, entryScores, exploreBlocks, explorePosts, exploreReactions, exploreReports, users } from "@/db/schema";
import type { Db } from "@/lib/db";
import { namesForEntry } from "@/lib/people";
import { emptyCounts, isExploreReaction, REACTION_KINDS, type ExploreReaction, type ReactionCounts, type ReactionKind } from "@/lib/reaction-input";
import { newShareId } from "@/lib/shares";

/** Ten at a time, then Show more sunsets (K1). */
export const EXPLORE_PAGE_SIZE = 10;

/** ?show=20: how many to show, in steps of ten, so going back from a sunset keeps your place. */
export function parseShow(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  if (!Number.isInteger(n) || n <= EXPLORE_PAGE_SIZE) return EXPLORE_PAGE_SIZE;
  return Math.min(Math.ceil(n / EXPLORE_PAGE_SIZE) * EXPLORE_PAGE_SIZE, 500);
}

/** Why a photo was held back (K12). */
export const HOLD_REASONS = ["child", "not_sunset", "unsafe", "unchecked"] as const;
export type HoldReason = (typeof HOLD_REASONS)[number];

/**
 * What the AI child check says: "child" means it may show a child, and it's held back. Stored on
 * the sunset, with "cleared" once Louise or Steve put it on Explore. "possible" is the first
 * check's answer (before #95), which held photos with nobody in them: it is checked again.
 */
export type ChildCheckResult = "none" | "child";
const OLD_CHILD_CHECK = "possible";

export type PostResult =
  | { status: "posted"; postId: string; people: boolean }
  /** The AI saw people: the owner confirms there are no children first (K11). */
  | { status: "confirm_people" }
  | { status: "held"; reason: HoldReason }
  /** The photo is still being checked (scored): try again in a minute. */
  | { status: "checking" }
  /** The child check couldn't run just now. Nothing was saved. */
  | { status: "try_again" }
  /** A copy of a friend's sunset, or one Louise and Steve took off Explore. */
  | { status: "not_allowed" }
  | { status: "not_found" };

export type PostStatus = "live" | "held" | "hidden";

/** The post on the owner's sunset, for Entry Detail (K4, K5) and Before you post (K3, K12). */
export type OwnPost = {
  id: string;
  status: PostStatus;
  holdReason: HoldReason | null;
  withStory: boolean;
  lookAgainAt: Date | null;
  counts: ReactionCounts;
};

const isKind = (k: string): k is ReactionKind => (REACTION_KINDS as readonly string[]).includes(k);

async function countsFor(db: Db, postIds: string[]): Promise<Map<string, ReactionCounts>> {
  const result = new Map<string, ReactionCounts>();
  if (!postIds.length) return result;
  const rows = await db
    .select({ postId: exploreReactions.postId, kind: exploreReactions.kind, n: count() })
    .from(exploreReactions)
    .where(inArray(exploreReactions.postId, postIds))
    .groupBy(exploreReactions.postId, exploreReactions.kind);
  for (const { postId, kind, n } of rows) {
    if (!isKind(kind)) continue;
    const counts = result.get(postId) ?? emptyCounts();
    counts[kind] = n;
    result.set(postId, counts);
  }
  return result;
}

const total = (counts: ReactionCounts | undefined) => (counts ? REACTION_KINDS.reduce((n, k) => n + counts[k], 0) : 0);

// ---- Posting (the owner) --------------------------------------------------------------------

export async function getOwnPost(db: Db, userId: string, entryId: string): Promise<OwnPost | null> {
  const [row] = await db
    .select({
      id: explorePosts.id,
      status: explorePosts.status,
      holdReason: explorePosts.holdReason,
      withStory: explorePosts.withStory,
      lookAgainAt: explorePosts.lookAgainAt,
    })
    .from(explorePosts)
    .where(and(eq(explorePosts.entryId, entryId), eq(explorePosts.userId, userId)));
  if (!row) return null;
  const counts = (await countsFor(db, [row.id])).get(row.id) ?? emptyCounts();
  return { ...row, status: row.status as PostStatus, holdReason: row.holdReason as HoldReason | null, counts };
}

/** Whether the sunset and safety check (the scorer) passed, failed, or hasn't finished. */
async function scoreCheck(db: Db, entryId: string): Promise<"passed" | "checking" | HoldReason> {
  const [row] = await db
    .select({ status: entryScores.status, details: entryScores.details })
    .from(entryScores)
    .where(and(eq(entryScores.entryId, entryId), eq(entryScores.scorerVersion, SCORER_VERSION)));
  if (!row || row.status === "pending") return "checking";
  if (row.status === "not_sunset") return "not_sunset";
  if (row.status !== "done") return "unchecked";
  const flag = (row.details as { scene?: { content_flag?: string } } | null)?.scene?.content_flag;
  // A score from before the safety flag existed can't say it's safe: Louise and Steve look.
  if (flag === undefined) return "unchecked";
  return flag === "none" ? "passed" : "unsafe";
}

async function savePost(
  db: Db,
  values: { userId: string; entryId: string; withStory: boolean; status: PostStatus; holdReason?: HoldReason | null; peopleConfirmed?: boolean },
  now: Date,
): Promise<string> {
  const set = {
    withStory: values.withStory,
    status: values.status,
    holdReason: values.holdReason ?? null,
    ...(values.peopleConfirmed && { peopleConfirmedAt: now }),
    ...(values.status === "live" && { postedAt: now }),
    updatedAt: now,
  };
  const [row] = await db
    .insert(explorePosts)
    .values({ id: newShareId(), userId: values.userId, entryId: values.entryId, ...set })
    .onConflictDoUpdate({ target: explorePosts.entryId, set })
    .returning({ id: explorePosts.id });
  return row.id;
}

/**
 * Post to Explore (K3 to K5, K11, K12). The checks, in order: the sunset and safety check
 * (from the score), the AI child check (run once, the first time, and kept on the sunset), and
 * then, when the AI saw people or the owner named anyone, the owner's "There are no children in
 * this photo". A photo that doesn't pass is held back with its reason. Posting again with the
 * post live only changes whether the story is included.
 */
export async function postToExplore(
  db: Db,
  userId: string,
  entryId: string,
  options: { withStory: boolean; noChildren: boolean },
  checkChildren: () => Promise<ChildCheckResult>,
  now = new Date(),
): Promise<PostResult> {
  const [entry] = await db
    .select({ copiedAt: entries.copiedAt, hasPeople: entries.hasPeople, childCheck: entries.childCheck, story: entries.story })
    .from(entries)
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
  if (!entry) return { status: "not_found" };
  if (entry.copiedAt) return { status: "not_allowed" };
  const withStory = options.withStory && Boolean(entry.story?.trim());

  const [existing] = await db.select({ status: explorePosts.status }).from(explorePosts).where(eq(explorePosts.entryId, entryId));
  if (existing?.status === "hidden") return { status: "not_allowed" };
  if (existing?.status === "live") {
    await db.update(explorePosts).set({ withStory, updatedAt: now }).where(eq(explorePosts.entryId, entryId));
    return { status: "posted", postId: (await getOwnPost(db, userId, entryId))!.id, people: false };
  }

  const hold = async (reason: HoldReason): Promise<PostResult> => {
    await savePost(db, { userId, entryId, withStory, status: "held", holdReason: reason }, now);
    return { status: "held", reason };
  };

  const scored = await scoreCheck(db, entryId);
  if (scored === "checking") return { status: "checking" };
  if (scored !== "passed") return hold(scored);

  let child = entry.childCheck;
  if (!child || child === OLD_CHILD_CHECK) {
    try {
      child = await checkChildren();
    } catch {
      return { status: "try_again" };
    }
    await db.update(entries).set({ childCheck: child, childCheckedAt: now }).where(eq(entries.id, entryId));
  }
  if (child === "child") return hold("child");

  const people = entry.hasPeople === true || (await namesForEntry(db, userId, entryId)).length > 0;
  if (people && !options.noChildren) return { status: "confirm_people" };

  const postId = await savePost(db, { userId, entryId, withStory, status: "live", peopleConfirmed: people }, now);
  return { status: "posted", postId, people };
}

/** Remove from Explore (K5). The sunset stays in the Journal. One Louise and Steve hid stays hidden. */
export async function removeFromExplore(db: Db, userId: string, entryId: string): Promise<boolean> {
  const rows = await db
    .delete(explorePosts)
    .where(and(eq(explorePosts.entryId, entryId), eq(explorePosts.userId, userId), ne(explorePosts.status, "hidden")))
    .returning({ id: explorePosts.id });
  return rows.length > 0;
}

/** "Ask us to look again" (K12): Louise and Steve see it in their list. */
export async function askToLookAgain(db: Db, userId: string, entryId: string, now = new Date()): Promise<boolean> {
  const rows = await db
    .update(explorePosts)
    .set({ lookAgainAt: now, updatedAt: now })
    .where(and(eq(explorePosts.entryId, entryId), eq(explorePosts.userId, userId), eq(explorePosts.status, "held")))
    .returning({ id: explorePosts.id });
  return rows.length > 0;
}

// ---- Looking (anyone signed in) -------------------------------------------------------------

export type ExploreItem = {
  id: string;
  entryId: string;
  ownerId: string;
  firstName: string;
  placeName: string | null;
  takenAt: Date;
  timeZone: string | null;
  title: string | null;
  /** Null when the owner left the story out. */
  story: string | null;
  photoWidth: number;
  photoHeight: number;
  /** How many reactions, all four kinds together ("7 reactions"). Never who. */
  reactionCount: number;
  postedAt: Date;
};

const itemColumns = {
  id: explorePosts.id,
  entryId: explorePosts.entryId,
  ownerId: explorePosts.userId,
  firstName: users.name,
  placeName: entries.placeName,
  takenAt: entries.takenAt,
  timeZone: entries.timeZone,
  title: entries.title,
  story: sql<string | null>`case when ${explorePosts.withStory} then ${entries.story} end`,
  photoWidth: entries.photoWidth,
  photoHeight: entries.photoHeight,
  postedAt: explorePosts.postedAt,
};

/**
 * What a viewer may see: live posts by accounts that aren't disabled, except ones they reported
 * (hidden from them at once, K15) and anyone they blocked or who blocked them (both ways, K13).
 */
const visible = (viewerId: string) =>
  and(
    eq(explorePosts.status, "live"),
    isNull(users.disabledAt),
    sql`not exists (select 1 from ${exploreReports} where ${exploreReports.postId} = ${explorePosts.id} and ${exploreReports.reporterId} = ${viewerId})`,
    sql`not exists (select 1 from ${exploreBlocks} where (${exploreBlocks.blockerId} = ${viewerId} and ${exploreBlocks.blockedId} = ${explorePosts.userId}) or (${exploreBlocks.blockerId} = ${explorePosts.userId} and ${exploreBlocks.blockedId} = ${viewerId}))`,
  );

const firstWord = (name: string) => name.trim().split(/\s+/)[0] ?? "";

async function withCounts(db: Db, rows: (Omit<ExploreItem, "reactionCount" | "postedAt"> & { postedAt: Date | null })[]): Promise<ExploreItem[]> {
  const counts = await countsFor(
    db,
    rows.map((r) => r.id),
  );
  return rows.map((r) => ({ ...r, firstName: firstWord(r.firstName), postedAt: r.postedAt!, reactionCount: total(counts.get(r.id)) }));
}

/** A sunset in the Explore list, with what its reactions row needs (#99, M7). */
export type ExploreListItem = ExploreItem & {
  counts: ReactionCounts;
  /** The viewer's own reactions. */
  mine: ReactionKind[];
  /** The viewer's own sunset: counts only, nothing to tap. */
  own: boolean;
};

/** Explore, newest first (K1, K10): the first `limit`, and whether there are more. */
export async function listExplore(db: Db, viewerId: string, limit: number): Promise<{ items: ExploreListItem[]; more: boolean }> {
  const rows = await db
    .select(itemColumns)
    .from(explorePosts)
    .innerJoin(entries, eq(entries.id, explorePosts.entryId))
    .innerJoin(users, eq(users.id, explorePosts.userId))
    .where(visible(viewerId))
    .orderBy(desc(explorePosts.postedAt), desc(explorePosts.id))
    .limit(limit + 1);
  const shown = rows.slice(0, limit);
  const ids = shown.map((r) => r.id);
  const [items, counts, mine] = await Promise.all([
    withCounts(db, shown),
    countsFor(db, ids),
    ids.length
      ? db
          .select({ postId: exploreReactions.postId, kind: exploreReactions.kind })
          .from(exploreReactions)
          .where(and(inArray(exploreReactions.postId, ids), eq(exploreReactions.userId, viewerId)))
      : Promise.resolve([]),
  ]);
  return {
    items: items.map((item) => ({
      ...item,
      counts: counts.get(item.id) ?? emptyCounts(),
      mine: REACTION_KINDS.filter((k) => mine.some((m) => m.postId === item.id && m.kind === k)),
      own: item.ownerId === viewerId,
    })),
    more: rows.length > limit,
  };
}

export type ExploreDetail = ExploreItem & {
  counts: ReactionCounts;
  /** The viewer's own reactions. */
  mine: ReactionKind[];
  own: boolean;
};

/** One sunset, opened (K2). Null when it isn't live (removed, held, hidden) or doesn't exist. */
export async function getExplorePost(db: Db, viewerId: string, postId: string): Promise<ExploreDetail | null> {
  const [row] = await db
    .select(itemColumns)
    .from(explorePosts)
    .innerJoin(entries, eq(entries.id, explorePosts.entryId))
    .innerJoin(users, eq(users.id, explorePosts.userId))
    .where(and(eq(explorePosts.id, postId), visible(viewerId)));
  if (!row) return null;
  const [[item], counts, mine] = await Promise.all([
    withCounts(db, [row]),
    countsFor(db, [postId]),
    db
      .select({ kind: exploreReactions.kind })
      .from(exploreReactions)
      .where(and(eq(exploreReactions.postId, postId), eq(exploreReactions.userId, viewerId))),
  ]);
  return {
    ...item,
    counts: counts.get(postId) ?? emptyCounts(),
    mine: mine.map((m) => m.kind).filter(isKind),
    own: row.ownerId === viewerId,
  };
}

/** Where a live post's photo is, for the Explore photo route. */
export async function explorePhoto(db: Db, viewerId: string, postId: string): Promise<{ ownerId: string; entryId: string } | null> {
  const [row] = await db
    .select({ ownerId: explorePosts.userId, entryId: explorePosts.entryId })
    .from(explorePosts)
    .innerJoin(users, eq(users.id, explorePosts.userId))
    .where(and(eq(explorePosts.id, postId), visible(viewerId)));
  return row ?? null;
}

/**
 * A tap on a reaction (K2): it counts at once, and tapping again takes it back. Not on your own
 * sunset. Returns the new counts and the viewer's reactions, or null if the post isn't live.
 */
export async function setExploreReaction(
  db: Db,
  viewerId: string,
  postId: string,
  kind: ExploreReaction,
  on: boolean,
): Promise<{ counts: ReactionCounts; mine: ReactionKind[] } | null> {
  if (!isExploreReaction(kind)) return null;
  const post = await explorePhoto(db, viewerId, postId);
  if (!post || post.ownerId === viewerId) return null;
  if (on) await db.insert(exploreReactions).values({ postId, userId: viewerId, kind }).onConflictDoNothing();
  else
    await db
      .delete(exploreReactions)
      .where(and(eq(exploreReactions.postId, postId), eq(exploreReactions.userId, viewerId), eq(exploreReactions.kind, kind)));
  const detail = await getExplorePost(db, viewerId, postId);
  return detail && { counts: detail.counts, mine: detail.mine };
}

// ---- Report and Block (K13 to K15) ----------------------------------------------------------

export const REPORT_REASONS = ["child", "unkind", "not_sunset", "not_theirs", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/**
 * Report this sunset (K14). It's hidden from the reporter at once; Louise and Steve look within a
 * day. Not your own. Reporting twice keeps the first report. False if the post isn't visible.
 */
export async function reportPost(db: Db, viewerId: string, postId: string, reason: ReportReason): Promise<boolean> {
  const post = await explorePhoto(db, viewerId, postId);
  if (!post || post.ownerId === viewerId) return false;
  await db.insert(exploreReports).values({ id: newShareId(), postId, reporterId: viewerId, reason }).onConflictDoNothing();
  return true;
}

/**
 * Block the person who posted it (K13, or "Block Maria too" after a report, K15). Works on a post
 * the viewer just reported, which they can no longer see. Not yourself.
 */
export async function blockPoster(db: Db, viewerId: string, postId: string): Promise<boolean> {
  const [post] = await db
    .select({ ownerId: explorePosts.userId })
    .from(explorePosts)
    .where(
      and(
        eq(explorePosts.id, postId),
        or(
          eq(explorePosts.status, "live"),
          sql`exists (select 1 from ${exploreReports} where ${exploreReports.postId} = ${explorePosts.id} and ${exploreReports.reporterId} = ${viewerId})`,
        ),
      ),
    );
  if (!post || post.ownerId === viewerId) return false;
  await db.insert(exploreBlocks).values({ blockerId: viewerId, blockedId: post.ownerId }).onConflictDoNothing();
  return true;
}

/** The first name of the person who posted it, for "Block Maria too" after a report (K15). */
export async function posterName(db: Db, postId: string): Promise<string | null> {
  const [row] = await db
    .select({ name: users.name })
    .from(explorePosts)
    .innerJoin(users, eq(users.id, explorePosts.userId))
    .where(eq(explorePosts.id, postId));
  return row ? firstWord(row.name) : null;
}

// ---- Louise and Steve's list (admins only; callers check) ------------------------------------

export type ReviewItem = {
  postId: string;
  entryId: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  title: string | null;
  status: PostStatus;
  holdReason: HoldReason | null;
  lookAgainAt: Date | null;
  /** Open reports, by reason. */
  reports: { reason: ReportReason; at: Date }[];
  /** When it first needed a look: the first open report, or the request to look again. */
  since: Date;
};

/** Everything waiting for a look: posts with open reports, and held photos with a request to look again. Oldest first. */
/** How many sunsets wait on Admin → Explore reports (open reports and look-again requests). */
export async function reviewCount(db: Db): Promise<number> {
  return (await listForReview(db)).length;
}

export async function listForReview(db: Db): Promise<ReviewItem[]> {
  const [reports, held] = await Promise.all([
    db
      .select({ postId: exploreReports.postId, reason: exploreReports.reason, at: exploreReports.createdAt })
      .from(exploreReports)
      .where(isNull(exploreReports.resolvedAt)),
    db
      .select({ postId: explorePosts.id })
      .from(explorePosts)
      .where(and(eq(explorePosts.status, "held"), sql`${explorePosts.lookAgainAt} is not null`)),
  ]);
  const ids = [...new Set([...reports.map((r) => r.postId), ...held.map((h) => h.postId)])];
  if (!ids.length) return [];
  const posts = await db
    .select({
      postId: explorePosts.id,
      entryId: explorePosts.entryId,
      ownerId: explorePosts.userId,
      ownerName: users.name,
      ownerEmail: users.email,
      title: entries.title,
      status: explorePosts.status,
      holdReason: explorePosts.holdReason,
      lookAgainAt: explorePosts.lookAgainAt,
    })
    .from(explorePosts)
    .innerJoin(entries, eq(entries.id, explorePosts.entryId))
    .innerJoin(users, eq(users.id, explorePosts.userId))
    .where(inArray(explorePosts.id, ids));
  return posts
    .map((p) => {
      const open = reports.filter((r) => r.postId === p.postId).map((r) => ({ reason: r.reason as ReportReason, at: r.at }));
      const times = [...open.map((r) => r.at.getTime()), ...(p.status === "held" && p.lookAgainAt ? [p.lookAgainAt.getTime()] : [])];
      return {
        ...p,
        status: p.status as PostStatus,
        holdReason: p.holdReason as HoldReason | null,
        reports: open,
        since: new Date(Math.min(...times)),
      };
    })
    .filter((p) => p.reports.length > 0 || (p.status === "held" && p.lookAgainAt))
    .sort((a, b) => a.since.getTime() - b.since.getTime());
}

/**
 * Keep: the post stays (or, if it was held back, goes live) and its reports close. A photo held
 * for a possible child is cleared, so it isn't held again. Returns the owner, for the log.
 */
export async function keepPost(db: Db, postId: string, now = new Date()): Promise<{ ownerId: string; entryId: string } | null> {
  const [post] = await db
    .select({ ownerId: explorePosts.userId, entryId: explorePosts.entryId, status: explorePosts.status, holdReason: explorePosts.holdReason })
    .from(explorePosts)
    .where(eq(explorePosts.id, postId));
  if (!post) return null;
  await db.update(exploreReports).set({ resolvedAt: now, resolution: "kept" }).where(and(eq(exploreReports.postId, postId), isNull(exploreReports.resolvedAt)));
  if (post.status !== "live") {
    await db
      .update(explorePosts)
      .set({ status: "live", holdReason: null, lookAgainAt: null, postedAt: now, updatedAt: now })
      .where(eq(explorePosts.id, postId));
    if (post.holdReason === "child") await db.update(entries).set({ childCheck: "cleared", childCheckedAt: now }).where(eq(entries.id, post.entryId));
  }
  return { ownerId: post.ownerId, entryId: post.entryId };
}

/** Hide: off Explore for good (the owner can't post it again), and its reports close. */
export async function hidePost(db: Db, postId: string, now = new Date()): Promise<{ ownerId: string; entryId: string } | null> {
  const [post] = await db
    .update(explorePosts)
    .set({ status: "hidden", lookAgainAt: null, updatedAt: now })
    .where(eq(explorePosts.id, postId))
    .returning({ ownerId: explorePosts.userId, entryId: explorePosts.entryId });
  if (!post) return null;
  await db.update(exploreReports).set({ resolvedAt: now, resolution: "hidden" }).where(and(eq(exploreReports.postId, postId), isNull(exploreReports.resolvedAt)));
  return post;
}

/** A photo held back for a child by the first child check (before #95). */
export type OldChildHold = { postId: string; entryId: string; userId: string };

/** Photos the first child check held back, for the admin's "Check held photos again". */
export function oldChildHolds(db: Db, limit = 1000): Promise<OldChildHold[]> {
  return db
    .select({ postId: explorePosts.id, entryId: explorePosts.entryId, userId: explorePosts.userId })
    .from(explorePosts)
    .innerJoin(entries, eq(entries.id, explorePosts.entryId))
    .where(and(eq(explorePosts.status, "held"), eq(explorePosts.holdReason, "child"), eq(entries.childCheck, OLD_CHILD_CHECK)))
    .orderBy(explorePosts.createdAt)
    .limit(limit);
}

/**
 * Checks a photo the first child check held back again, with today's rules (#95). It may still
 * show a child: it stays held. Otherwise it goes on Explore, as its owner asked, unless people
 * are in it or named: then the hold is lifted, so the owner can post it again and confirm there
 * are no children (K11). Throws when the check couldn't run, leaving everything as it was.
 */
export async function recheckChildHold(
  db: Db,
  hold: OldChildHold,
  checkChildren: () => Promise<ChildCheckResult>,
  now = new Date(),
): Promise<"held" | "posted" | "lifted"> {
  const child = await checkChildren();
  await db.update(entries).set({ childCheck: child, childCheckedAt: now }).where(eq(entries.id, hold.entryId));
  if (child === "child") return "held";
  const [entry] = await db.select({ hasPeople: entries.hasPeople }).from(entries).where(eq(entries.id, hold.entryId));
  const people = entry?.hasPeople === true || (await namesForEntry(db, hold.userId, hold.entryId)).length > 0;
  if (people) {
    await db.delete(explorePosts).where(and(eq(explorePosts.id, hold.postId), eq(explorePosts.status, "held")));
    return "lifted";
  }
  await db
    .update(explorePosts)
    .set({ status: "live", holdReason: null, lookAgainAt: null, postedAt: now, updatedAt: now })
    .where(and(eq(explorePosts.id, hold.postId), eq(explorePosts.status, "held")));
  return "posted";
}

// ---- Knowing when someone responds (6.9b) ----------------------------------------------------

export type ExploreReactionRow = { entryId: string; postId: string; userId: string; kind: ReactionKind; at: Date };

/** New Explore reactions on the owner's posts: after they last opened the sunset. Never emailed. */
export async function newExploreReactions(db: Db, ownerId: string): Promise<(ExploreReactionRow & { closedAt: Date | null })[]> {
  const rows = await db
    .select({
      entryId: explorePosts.entryId,
      postId: explorePosts.id,
      userId: exploreReactions.userId,
      kind: exploreReactions.kind,
      at: exploreReactions.createdAt,
      closedAt: explorePosts.reactionCardClosedAt,
    })
    .from(exploreReactions)
    .innerJoin(explorePosts, eq(explorePosts.id, exploreReactions.postId))
    .where(
      and(
        eq(explorePosts.userId, ownerId),
        eq(explorePosts.status, "live"),
        or(isNull(explorePosts.reactionsSeenAt), lt(explorePosts.reactionsSeenAt, exploreReactions.createdAt)),
      ),
    )
    .orderBy(exploreReactions.createdAt);
  return rows.flatMap((r) => (isKind(r.kind) ? [{ ...r, kind: r.kind }] : []));
}

/** Opening the sunset sees its Explore reactions so far. */
export async function markExploreReactionsSeen(db: Db, ownerId: string, entryId: string, now = new Date()): Promise<void> {
  await db
    .update(explorePosts)
    .set({ reactionsSeenAt: now })
    .where(and(eq(explorePosts.entryId, entryId), eq(explorePosts.userId, ownerId)));
}

/** × on the "people on Explore reacted" card. */
export async function closeExploreReactionCard(db: Db, ownerId: string, postId: string, now = new Date()): Promise<void> {
  await db
    .update(explorePosts)
    .set({ reactionCardClosedAt: now })
    .where(and(eq(explorePosts.id, postId), eq(explorePosts.userId, ownerId)));
}

// ---- Download your sunsets -------------------------------------------------------------------

/** The owner's posts and the reactions they gave on Explore, for the ZIP. */
export async function exploreForExport(db: Db, userId: string) {
  const [posts, given, reported, blocked] = await Promise.all([
    db
      .select({ entryId: explorePosts.entryId, status: explorePosts.status, withStory: explorePosts.withStory, postedAt: explorePosts.postedAt })
      .from(explorePosts)
      .where(eq(explorePosts.userId, userId)),
    db
      .select({ title: entries.title, takenAt: entries.takenAt, kind: exploreReactions.kind, at: exploreReactions.createdAt })
      .from(exploreReactions)
      .innerJoin(explorePosts, eq(explorePosts.id, exploreReactions.postId))
      .innerJoin(entries, eq(entries.id, explorePosts.entryId))
      .where(eq(exploreReactions.userId, userId)),
    db
      .select({ reason: exploreReports.reason, at: exploreReports.createdAt })
      .from(exploreReports)
      .where(eq(exploreReports.reporterId, userId)),
    db
      .select({ name: users.name, at: exploreBlocks.createdAt })
      .from(exploreBlocks)
      .innerJoin(users, eq(users.id, exploreBlocks.blockedId))
      .where(eq(exploreBlocks.blockerId, userId)),
  ]);
  return {
    posts: new Map(posts.map((p) => [p.entryId, p])),
    given,
    reported,
    blocked: blocked.map((b) => ({ name: firstWord(b.name), at: b.at })),
  };
}
