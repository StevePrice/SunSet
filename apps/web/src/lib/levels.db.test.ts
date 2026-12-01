// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
// The AI is never called: the test users have AI story help off, so the moment check stops at the
// gate and a person's moment falls back to their own words.
import { refreshLevel } from "@sunset/db/levels";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { createEntry } from "./entries";
import {
  addPersonMoment,
  callOnce,
  getLevel,
  markHowLevelsTapped,
  markLevelSeen,
  nextOnceNumber,
  removeMoment,
  runMomentCheck,
  showQuietLevelsLink,
  undoOnce,
} from "./levels";

const url = process.env.TEST_DATABASE_URL;
const blank = { story: null, takenAt: null, location: null, photoWidth: 1, photoHeight: 1 };
const env = { ANTHROPIC_API_KEY: "unused" };

describe.skipIf(!url)("rarity levels", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const user = `levels-${crypto.randomUUID()}`;
  const other = `levels-other-${crypto.randomUUID()}`;
  const [a, b, c, d] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];

  /** What the scorer does at save: the sky level, then the level from the parts. */
  async function scored(id: string, sky: number, average: number) {
    await db.update(schema.entries).set({ skyLevel: sky, skyAverage: average }).where(eq(schema.entries.id, id));
    return refreshLevel(db, id);
  }

  beforeAll(async () => {
    await db.insert(schema.users).values([
      { id: user, name: "Lou", email: `${user}@example.com`, aiStoryHelp: false },
      { id: other, name: "Oth", email: `${other}@example.com`, aiStoryHelp: false },
    ]);
    await createEntry(db, user, a, { ...blank, takenAt: new Date("2026-06-14T03:00:00Z"), timeZone: "America/Los_Angeles" });
    await createEntry(db, user, b, { ...blank, takenAt: new Date("2026-07-25T03:00:00Z"), timeZone: "America/Los_Angeles" });
    await createEntry(db, user, c, { ...blank, takenAt: new Date("2025-07-25T03:00:00Z") });
  });
  afterAll(async () => {
    await pool.query("delete from users where id = any($1)", [[user, other]]);
    await pool.end();
  });

  it("has no level until scored, then the sky level", async () => {
    expect((await getLevel(db, user, a))?.level).toBeNull();
    expect(await scored(a, 2, 8.1)).toBe(2);
    expect(await getLevel(db, user, a)).toMatchObject({ level: 2, skyLevel: 2, skyAverage: 8.1, moment: false, called: false });
  });

  it("keeps a moment found before scoring finished, one level up", async () => {
    await db.update(schema.entries).set({ moment: true, momentReason: "Your anniversary.", momentSource: "ai" }).where(eq(schema.entries.id, b));
    expect(await scored(b, 1, 6.8)).toBe(2);
  });

  it("never checks a sunset without a story, and respects AI story help being off", async () => {
    expect(await runMomentCheck(db, env, user, c)).toBe(false);
    await db.update(schema.entries).set({ story: "Our 40th anniversary on the beach." }).where(eq(schema.entries.id, c));
    expect(await runMomentCheck(db, env, user, c)).toBe(false);
    expect((await getLevel(db, user, c))?.moment).toBe(false);
  });

  it("adds the person's own moment with a reason from their words, and removes it", async () => {
    await scored(c, 0, 5.2);
    const words = "It was the first sunset we watched after Dad's surgery and he walked all the way to the overlook.";
    expect(await addPersonMoment(db, env, user, c, words, false)).toBe(true);
    const level = await getLevel(db, user, c);
    expect(level).toMatchObject({ level: 1, moment: true, momentSource: "person", called: false });
    expect(level?.momentReason).toBe("It was the first sunset we watched after Dad's surgery and he walked all the…");
    expect(await removeMoment(db, user, c)).toBe(true);
    expect(await getLevel(db, user, c)).toMatchObject({ level: 0, moment: false, momentReason: null });
  });

  it("calls it Once in a Lifetime and undoes it", async () => {
    expect(await callOnce(db, user, a)).toBe(true);
    expect(await getLevel(db, user, a)).toMatchObject({ level: 3, called: true });
    expect(await undoOnce(db, user, a)).toBe(true);
    expect(await getLevel(db, user, a)).toMatchObject({ level: 2, called: false });
  });

  it("won't change someone else's sunset", async () => {
    expect(await callOnce(db, other, b)).toBe(false);
    expect(await removeMoment(db, other, b)).toBe(false);
    expect(await addPersonMoment(db, env, other, b, "mine now", true)).toBe(false);
    expect(await getLevel(db, other, b)).toBeNull();
    expect((await getLevel(db, user, b))?.level).toBe(2);
  });

  it("counts the person's own calls by the sunset's calendar year", async () => {
    expect(await nextOnceNumber(db, user, a)).toBe(1);
    await callOnce(db, user, b);
    expect(await nextOnceNumber(db, user, a)).toBe(2);
    // c is in 2025: b's call doesn't count for it.
    expect(await nextOnceNumber(db, user, c)).toBe(1);
    await undoOnce(db, user, b);
  });

  it("claims the first Special-or-higher line once, ever", async () => {
    await markLevelSeen(db, user, c); // Everyday: no line
    expect((await getLevel(db, user, c))?.levelSeen).toBe(0);
    expect(await markLevelSeen(db, user, a)).toEqual({ first: true });
    expect(await markLevelSeen(db, user, b)).toEqual({ first: false });
    expect((await getLevel(db, user, a))?.levelSeen).toBe(2);
  });

  it("shows the quiet link on the first 3 sunsets only, until Special or a tap", async () => {
    // This user already has an Extraordinary sunset.
    expect(await showQuietLevelsLink(db, user)).toBe(false);
    await createEntry(db, other, d, blank);
    await scored(d, 0, 4);
    expect(await showQuietLevelsLink(db, other)).toBe(true);
    await markHowLevelsTapped(db, other);
    expect(await showQuietLevelsLink(db, other)).toBe(false);
  });
});
