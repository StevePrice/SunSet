// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { addableShare, addSharedSunset, sharedCopy, type ClaimBucket } from "./claims";
import { createEntry, getEntry, photoKey } from "./entries";
import { createVisitor } from "./reactions";
import { canKeepSentBack, keepSentBack, planSendBack, planSentBackClip, reactionsOnKept, saveSentBack, saveSentBackClip, toggleSentBackReaction } from "./sent-backs";
import { createShare } from "./shares";

const url = process.env.TEST_DATABASE_URL;

function memoryBucket() {
  const objects = new Map<string, ArrayBuffer>();
  const bucket = {
    async get(key: string) {
      const body = objects.get(key);
      return body ? { arrayBuffer: async () => body, httpMetadata: { contentType: "image/jpeg" } } : null;
    },
    async put(key: string, body: ArrayBuffer) {
      objects.set(key, body);
    },
    async delete(key: string) {
      objects.delete(key);
    },
  };
  return { objects, bucket: bucket as unknown as ClaimBucket };
}

describe.skipIf(!url)("Keeping a sunset sent back, and Add to my Journal on later links (Phase 4g steps 7–8)", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const louise = `louise-${crypto.randomUUID()}`;
  const steve = `steve-${crypto.randomUUID()}`;
  const visitors: string[] = [];
  const { objects, bucket } = memoryBucket();
  const sharedEntry = async (includeVoice = false) => {
    const entryId = crypto.randomUUID();
    await createEntry(db, louise, entryId, { story: "Gold over the bay", takenAt: new Date("2026-12-01T01:00:00Z"), location: null, photoWidth: 2560, photoHeight: 1440 });
    objects.set(photoKey(louise, entryId, "display"), new ArrayBuffer(8));
    objects.set(photoKey(louise, entryId, "thumb"), new ArrayBuffer(4));
    const share = (await createShare(db, louise, entryId, "UTC"))!;
    if (includeVoice) await db.update(schema.shares).set({ includeVoice: true }).where(eq(schema.shares.id, share.id));
    return { entryId, shareId: share.id };
  };

  beforeAll(async () => {
    await db.insert(schema.users).values([
      { id: louise, name: "Louise", email: `${louise}@example.com` },
      { id: steve, name: "Steve", email: `${steve}@example.com` },
    ]);
  });

  afterAll(async () => {
    for (const id of [louise, steve]) await pool.query("delete from users where id = $1", [id]);
    if (visitors.length) await pool.query("delete from reaction_visitors where id = any($1)", [visitors]);
    await pool.end();
  });

  it("makes the sender's own entry from the sunset they sent, once, with its story, recording and label", async () => {
    const { shareId } = await sharedEntry();
    const visitor = await createVisitor(db, "Steve");
    visitors.push(visitor);
    // Recorded, then sent: a morning photo in Los Angeles.
    const clip = (await planSentBackClip(db, shareId, visitor, "m4a"))!;
    await saveSentBackClip(db, shareId, visitor, { id: clip.id, r2Key: clip.r2Key, contentType: "audio/mp4", durationMs: 20_000, sizeBytes: 3 });
    objects.set(clip.r2Key, new ArrayBuffer(3));
    const planned = await planSendBack(db, shareId, visitor);
    if (planned.status !== "ok") throw new Error(planned.status);
    const photo = `entries/${louise}/sent-backs/${planned.plan.id}/display.jpg`;
    objects.set(photo, new ArrayBuffer(8));
    objects.set(photo.replace("display", "thumb"), new ArrayBuffer(4));
    await saveSentBack(db, shareId, visitor, planned.plan, {
      photo: { r2Key: photo, width: 800, height: 600 },
      text: "From the pier, before work.",
      spoken: true,
      takenAt: new Date("2026-12-20T15:30:00Z"),
      timeZone: "America/Los_Angeles",
    });
    const id = planned.plan.id;

    // Only the friend who sent it.
    expect(await canKeepSentBack(db, id, null)).toBe(false);
    const other = await createVisitor(db, "Maria");
    visitors.push(other);
    expect(await canKeepSentBack(db, id, other)).toBe(false);
    expect(await canKeepSentBack(db, id, visitor)).toBe(true);
    // Not by the owner.
    expect(await keepSentBack(db, bucket, louise, id)).toBeNull();

    await toggleSentBackReaction(db, louise, id, "love");
    const entryId = (await keepSentBack(db, bucket, steve, id))!;
    expect(entryId).toBeTruthy();
    const entry = (await getEntry(db, steve, entryId))!;
    expect(entry).toMatchObject({ story: "From the pier, before work.", skyMoment: "sunrise", timeZone: "America/Los_Angeles", copy: null });
    expect(objects.has(photoKey(steve, entryId, "display"))).toBe(true);
    const clips = await db.select().from(schema.storyClips).where(eq(schema.storyClips.entryId, entryId));
    expect(clips).toHaveLength(1);
    expect(objects.has(clips[0].r2Key)).toBe(true);
    expect(await reactionsOnKept(db, steve, entryId)).toEqual({ ownerName: "Louise", reactions: ["love"] });
    expect(await reactionsOnKept(db, louise, entryId)).toBeNull();

    // Once only.
    expect(await canKeepSentBack(db, id, visitor)).toBe(false);
    expect(await keepSentBack(db, bucket, steve, id)).toBeNull();
  });

  it("copies a sunset from a normal link only when asked, once, never your own", async () => {
    const { entryId, shareId } = await sharedEntry(true);
    expect(await addableShare(db, shareId, louise)).toBeNull();
    expect(await addableShare(db, shareId, steve)).toMatchObject({ ownerName: "Louise", entryId });
    expect(await sharedCopy(db, shareId, steve)).toBeNull();
    const visitor = await createVisitor(db, "Steve");
    visitors.push(visitor);
    await db.insert(schema.storyAdditions).values({ id: crypto.randomUUID().replace(/-/g, "").slice(0, 22), entryId, shareId, visitorId: visitor, body: "I remember this one.", sentAt: new Date() });

    const copyId = (await addSharedSunset(db, bucket, steve, shareId, visitor))!;
    const copy = (await getEntry(db, steve, copyId))!;
    expect(copy.copy).toMatchObject({ sharedByName: "Louise" });
    expect(copy.copy?.sharedStory).toBe("Gold over the bay");
    expect(copy.copy?.addedStory).toBe("I remember this one.");
    expect(await addableShare(db, shareId, steve)).toBeNull();
    // The link then says where it is.
    expect(await sharedCopy(db, shareId, steve)).toBe(copyId);
    expect(await sharedCopy(db, shareId, louise)).toBeNull();
    expect(await addSharedSunset(db, bucket, steve, shareId, visitor)).toBeNull();
  });
});
