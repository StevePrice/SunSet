// Rarity levels on the web side (Rarity Levels PRD): reading an entry's level, the moment check when
// the owner saves their story or names, and the owner's own choices ("Was this a special moment?",
// "It was once in a lifetime", Remove this moment, Undo). Every function is scoped to the owner.
// The scorer sets the sky level; levels.ts in @sunset/db works out the stored level from the parts.
import { refreshLevel } from "@sunset/db/levels";
import { isLevel, type Level } from "@sunset/scoring";
import { and, count, eq, isNotNull, ne, sql } from "drizzle-orm";
import { entries, users } from "@/db/schema";
import type { Db } from "@/lib/db";
import { namesForEntry } from "@/lib/people";
import { checkMoment, type AiEnv } from "@/lib/story/ai";
import { withAi } from "@/lib/story/ai-guard";

export type EntryLevel = {
  /** Null until the photo is scored (or when it wasn't a sunset). */
  level: Level | null;
  skyLevel: Level | null;
  skyAverage: number | null;
  moment: boolean;
  momentReason: string | null;
  momentLabel: string | null;
  momentSource: "ai" | "person" | null;
  /** The owner called it Once in a Lifetime. */
  called: boolean;
  /** The level the owner last saw revealed; null if never. */
  levelSeen: Level | null;
};

const levelColumns = {
  level: entries.level,
  skyLevel: entries.skyLevel,
  skyAverage: entries.skyAverage,
  moment: entries.moment,
  momentReason: entries.momentReason,
  momentLabel: entries.momentLabel,
  momentSource: entries.momentSource,
  levelSource: entries.levelSource,
  levelSeen: entries.levelSeen,
};

const asLevel = (n: number | null): Level | null => (isLevel(n) ? n : null);

export async function getLevel(db: Db, userId: string, entryId: string): Promise<EntryLevel | null> {
  const [row] = await db
    .select(levelColumns)
    .from(entries)
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
  if (!row) return null;
  return {
    level: asLevel(row.level),
    skyLevel: asLevel(row.skyLevel),
    skyAverage: row.skyAverage,
    moment: row.moment,
    momentReason: row.moment ? row.momentReason : null,
    momentLabel: row.moment ? row.momentLabel : null,
    momentSource: row.moment && (row.momentSource === "ai" || row.momentSource === "person") ? row.momentSource : null,
    called: row.levelSource === "person",
    levelSeen: asLevel(row.levelSeen),
  };
}

async function owns(db: Db, userId: string, entryId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: entries.id })
    .from(entries)
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
  return Boolean(row);
}

/**
 * Step 2: "Is this a meaningful moment?", from the owner's story, names and the photo clues. Runs
 * when the owner saves or changes their story or names; never on friends' additions. No story, no
 * step up. The level only goes up: a "no" never removes a moment found before, and a moment the
 * owner added is left as it is. Returns whether a new moment was found.
 */
export async function runMomentCheck(db: Db, env: AiEnv, userId: string, entryId: string): Promise<boolean> {
  const [row] = await db
    .select({ story: entries.story, photoClues: entries.photoClues, moment: entries.moment, copiedAt: entries.copiedAt })
    .from(entries)
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
  // Copies (Phase 4g) have no level and make no AI calls.
  if (!row?.story?.trim() || row.moment || row.copiedAt) return false;
  const names = await namesForEntry(db, userId, entryId);
  const result = await withAi(db, userId, "moment", () =>
    checkMoment(env, { story: row.story!, names, photoClues: row.photoClues }),
  );
  if (!result || result === "off" || result === "limited") return false;
  await db
    .update(entries)
    .set({
      momentCheckedAt: new Date(),
      ...(result.moment && { moment: true, momentReason: result.reason, momentLabel: result.label || null, momentSource: "ai" }),
    })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId), eq(entries.moment, false)));
  if (result.moment) await refreshLevel(db, entryId);
  return result.moment;
}

/** The owner's own words as a moment reason when the AI can't write one: the first 15 words. */
export function reasonFromWords(text: string): string {
  const words = text.trim().replace(/\s+/g, " ").split(" ");
  return words.length <= 15 ? words.join(" ") : `${words.slice(0, 15).join(" ")}…`;
}

/**
 * Step 3: "What made it special?" saved. The words are already added to the story by the caller;
 * this marks the moment (source person) with a reason written from them, and calls it Once in a
 * Lifetime when the box was checked (step 4).
 */
export async function addPersonMoment(
  db: Db,
  env: AiEnv,
  userId: string,
  entryId: string,
  words: string,
  once: boolean,
): Promise<boolean> {
  if (!(await owns(db, userId, entryId))) return false;
  const names = await namesForEntry(db, userId, entryId);
  const written = await withAi(db, userId, "moment", () => checkMoment(env, { story: words, names, photoClues: null }));
  const ai = written && written !== "off" && written !== "limited" && written.reason ? written : null;
  await db
    .update(entries)
    .set({
      moment: true,
      momentSource: "person",
      momentReason: ai?.reason ?? reasonFromWords(words),
      momentLabel: ai?.label || null,
      ...(once && { levelSource: "person", onceCalledAt: new Date() }),
    })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
  await refreshLevel(db, entryId);
  return true;
}

/** Score details: Remove this moment. One of the only two ways a level goes down. */
export async function removeMoment(db: Db, userId: string, entryId: string): Promise<boolean> {
  const rows = await db
    .update(entries)
    .set({ moment: false, momentReason: null, momentLabel: null, momentSource: null })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)))
    .returning({ id: entries.id });
  if (rows.length) await refreshLevel(db, entryId);
  return rows.length > 0;
}

/** Step 4 from Score details (the AI found the moment): Yes, it was. */
export async function callOnce(db: Db, userId: string, entryId: string): Promise<boolean> {
  const rows = await db
    .update(entries)
    .set({ levelSource: "person", onceCalledAt: new Date() })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId), isNotNull(entries.skyLevel)))
    .returning({ id: entries.id });
  if (rows.length) await refreshLevel(db, entryId);
  return rows.length > 0;
}

/** Score details: "Undo, go back to [level]". */
export async function undoOnce(db: Db, userId: string, entryId: string): Promise<boolean> {
  const rows = await db
    .update(entries)
    .set({ levelSource: "worked_out", onceCalledAt: null })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)))
    .returning({ id: entries.id });
  if (rows.length) await refreshLevel(db, entryId);
  return rows.length > 0;
}

// The sunset's calendar year, in its own time zone (the one date rule).
const sunsetYear = sql<number>`extract(year from ${entries.takenAt} at time zone coalesce(${entries.timeZone}, 'UTC'))`;

/**
 * "This will be your 2nd Once in a Lifetime this year": the owner's own calls in the calendar year
 * of this sunset's date, not counting this one, plus one.
 */
export async function nextOnceNumber(db: Db, userId: string, entryId: string): Promise<number> {
  const [entry] = await db
    .select({ year: sunsetYear })
    .from(entries)
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
  if (!entry) return 1;
  const [row] = await db
    .select({ n: count() })
    .from(entries)
    .where(
      and(
        eq(entries.userId, userId),
        ne(entries.id, entryId),
        eq(entries.levelSource, "person"),
        sql`${sunsetYear} = ${Number(entry.year)}`,
      ),
    );
  return (row?.n ?? 0) + 1;
}

/** "1st", "2nd", "3rd", "11th"… */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
}

/** The line under the checked box. */
export function onceLine(n: number): string {
  return n === 1 ? "This will be your first Once in a Lifetime this year." : `This will be your ${ordinal(n)} Once in a Lifetime this year.`;
}

/**
 * The reveal was shown: remember the level, so it plays once per level change. Returns true when
 * this is the owner's first Special-or-higher reveal ("Your first Special sunset"), which is
 * claimed here so it shows only once, ever.
 */
export async function markLevelSeen(db: Db, userId: string, entryId: string): Promise<{ first: boolean }> {
  const [row] = await db
    .update(entries)
    .set({ levelSeen: sql`${entries.level}` })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId), isNotNull(entries.level)))
    .returning({ level: entries.level });
  if (!row || (row.level ?? 0) < 1) return { first: false };
  const claimed = await db
    .update(users)
    .set({ firstLevelEntryId: entryId })
    .where(and(eq(users.id, userId), sql`${users.firstLevelEntryId} IS NULL`))
    .returning({ id: users.id });
  return { first: claimed.length > 0 };
}

/** Remembers the current level as seen, with no reveal and no first-level line. */
export async function setLevelSeen(db: Db, userId: string, entryId: string): Promise<void> {
  await db
    .update(entries)
    .set({ levelSeen: sql`${entries.level}` })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId)));
}

/**
 * The quiet "How levels work" link (H9b): on a person's first 3 sunsets, until one reaches Special
 * or higher, and until they tap it. People with more than 3 sunsets never see it.
 */
export async function showQuietLevelsLink(db: Db, userId: string): Promise<boolean> {
  const [user] = await db.select({ tapped: users.howLevelsTappedAt }).from(users).where(eq(users.id, userId));
  if (!user || user.tapped) return false;
  const [row] = await db
    .select({ total: count(), best: sql<number>`coalesce(max(${entries.level}), 0)` })
    .from(entries)
    .where(eq(entries.userId, userId));
  return (row?.total ?? 0) <= 3 && Number(row?.best ?? 0) < 1;
}

export async function markHowLevelsTapped(db: Db, userId: string): Promise<void> {
  await db.update(users).set({ howLevelsTappedAt: new Date() }).where(eq(users.id, userId));
}

export async function markMomentChecked(db: Db, entryId: string): Promise<void> {
  await db.update(entries).set({ momentCheckedAt: new Date() }).where(eq(entries.id, entryId));
}

/** Admin → Check moments: entries saved before levels with a story, not yet checked (PRD 8). */
export async function entriesNeedingMomentCheck(db: Db, limit: number): Promise<{ id: string; userId: string }[]> {
  return db
    .select({ id: entries.id, userId: entries.userId })
    .from(entries)
    .where(
      and(
        sql`${entries.momentCheckedAt} IS NULL`,
        eq(entries.moment, false),
        isNotNull(entries.level),
        sql`coalesce(trim(${entries.story}), '') <> ''`,
      ),
    )
    .limit(limit);
}
