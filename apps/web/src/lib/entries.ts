// The only module that reads or writes Journal entries. Every function takes the signed-in
// user's ID and scopes its query to it, so one user can never see or change another's entries.
import { isLevel, SCORER_VERSION, type Level } from "@sunset/scoring";
import { and, desc, eq, sql } from "drizzle-orm";
import { copiedClips, entries, entryScores } from "@/db/schema";
import type { Db } from "@/lib/db";
import type { EntryInput, Location } from "@/lib/entry-input";
import type { SkyMoment, SkyMomentSource } from "@/lib/sky-moment";

export type Entry = {
  id: string;
  story: string | null;
  title: string | null;
  caption: string | null;
  takenAt: Date;
  location: Location | null;
  /** "Carlsbad, California": typed by the owner or the nearest town. */
  placeName: string | null;
  /** The time zone the date is shown in (Phase 4e, one date rule). */
  timeZone: string | null;
  /** The scorer's people check (never who); null until scored by v2.1+. */
  hasPeople: boolean | null;
  /** Sunrise or Sunset (PRD 6.11a) and where the label came from. */
  skyMoment: SkyMoment;
  skyMomentSource: SkyMomentSource;
  photoWidth: number;
  photoHeight: number;
  createdAt: Date;
  /** A sunset someone shared with this person, copied when they joined (Phase 4g); null otherwise. */
  copy: EntryCopy | null;
};

export type EntryCopy = {
  /** "Shared by Louise". */
  sharedByName: string | null;
  /** The sharer's story, read-only. */
  sharedStory: string | null;
  /** What this person added to the story on their link. */
  addedStory: string | null;
  /** They added something, typed or spoken. */
  added: boolean;
};

const columns = {
  id: entries.id,
  story: entries.story,
  title: entries.title,
  caption: entries.caption,
  takenAt: entries.takenAt,
  location: entries.location,
  placeName: entries.placeName,
  timeZone: entries.timeZone,
  hasPeople: entries.hasPeople,
  skyMoment: entries.skyMoment,
  skyMomentSource: entries.skyMomentSource,
  photoWidth: entries.photoWidth,
  photoHeight: entries.photoHeight,
  createdAt: entries.createdAt,
  copiedAt: entries.copiedAt,
  sharedByName: entries.sharedByName,
  sharedStory: entries.sharedStory,
  addedStory: entries.addedStory,
  addedSpoken: sql<boolean>`exists (select 1 from ${copiedClips} where ${copiedClips.entryId} = ${entries.id} and ${copiedClips.role} = 'added')`,
};

function toEntry(row: {
  id: string;
  story: string | null;
  title: string | null;
  caption: string | null;
  takenAt: Date;
  location: { x: number; y: number } | null;
  placeName: string | null;
  timeZone: string | null;
  hasPeople: boolean | null;
  skyMoment: string;
  skyMomentSource: string;
  photoWidth: number;
  photoHeight: number;
  createdAt: Date;
  copiedAt: Date | null;
  sharedByName: string | null;
  sharedStory: string | null;
  addedStory: string | null;
  addedSpoken: boolean;
}): Entry {
  const { location, skyMoment, skyMomentSource, copiedAt, sharedByName, sharedStory, addedStory, addedSpoken, ...rest } = row;
  return {
    ...rest,
    copy: copiedAt ? { sharedByName, sharedStory, addedStory, added: Boolean(addedStory) || addedSpoken } : null,
    location: location && { latitude: location.y, longitude: location.x },
    skyMoment: skyMoment === "sunrise" ? "sunrise" : "sunset",
    skyMomentSource: skyMomentSource === "time" || skyMomentSource === "person" ? skyMomentSource : "default",
  };
}

export { entryPhotoKeys, photoKey } from "@sunset/db/photos";

export async function createEntry(
  db: Db,
  userId: string,
  id: string,
  input: EntryInput & { skyMoment?: SkyMoment; skyMomentSource?: SkyMomentSource },
): Promise<Entry> {
  const [row] = await db
    .insert(entries)
    .values({
      id,
      userId,
      story: input.story,
      takenAt: input.takenAt ?? new Date(),
      location: input.location && { x: input.location.longitude, y: input.location.latitude },
      placeName: input.placeName ?? null,
      timeZone: input.timeZone ?? null,
      skyMoment: input.skyMoment ?? "sunset",
      skyMomentSource: input.skyMomentSource ?? "default",
      photoWidth: input.photoWidth,
      photoHeight: input.photoHeight,
    })
    .returning(columns);
  return toEntry(row);
}

export async function listEntries(db: Db, userId: string): Promise<(Entry & { displayScore: number | null; level: Level | null })[]> {
  const rows = await db
    .select({ ...columns, displayScore: entryScores.displayScore, level: entries.level })
    .from(entries)
    .leftJoin(
      entryScores,
      and(eq(entryScores.entryId, entries.id), eq(entryScores.scorerVersion, SCORER_VERSION)),
    )
    .where(eq(entries.userId, userId))
    .orderBy(desc(entries.takenAt), desc(entries.createdAt));
  return rows.map(({ displayScore, level, ...row }) => ({ ...toEntry(row), displayScore, level: isLevel(level) ? level : null }));
}

export async function getEntry(db: Db, userId: string, id: string): Promise<Entry | null> {
  const [row] = await db
    .select(columns)
    .from(entries)
    .where(and(eq(entries.id, id), eq(entries.userId, userId)));
  return row ? toEntry(row) : null;
}

export async function updateEntry(
  db: Db,
  userId: string,
  id: string,
  changes: { story: string | null; location?: Location | null; title?: string | null; caption?: string | null },
): Promise<boolean> {
  const rows = await db
    .update(entries)
    .set({
      story: changes.story,
      ...(changes.title !== undefined && { title: changes.title }),
      ...(changes.caption !== undefined && { caption: changes.caption }),
      ...(changes.location !== undefined && {
        location: changes.location && { x: changes.location.longitude, y: changes.location.latitude },
        // The name came from the location (or describes it), so it goes with it.
        ...(changes.location === null && { placeName: null }),
      }),
    })
    .where(and(eq(entries.id, id), eq(entries.userId, userId)))
    .returning({ id: entries.id });
  return rows.length > 0;
}

export async function deleteEntry(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(entries)
    .where(and(eq(entries.id, id), eq(entries.userId, userId)))
    .returning({ id: entries.id });
  return rows.length > 0;
}

/** The person chose Sunrise or Sunset in Edit (PRD 6.11b). Their choice wins from now on. */
export async function setSkyMoment(db: Db, userId: string, id: string, moment: SkyMoment): Promise<{ changed: boolean } | null> {
  const [before] = await db
    .select({ skyMoment: entries.skyMoment })
    .from(entries)
    .where(and(eq(entries.id, id), eq(entries.userId, userId)));
  if (!before) return null;
  await db
    .update(entries)
    .set({ skyMoment: moment, skyMomentSource: "person" })
    .where(and(eq(entries.id, id), eq(entries.userId, userId)));
  return { changed: before.skyMoment !== moment };
}
