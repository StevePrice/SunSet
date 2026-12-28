// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { claimSunsets, declineClaim, findClaimable, latestClaim, listCopiedClips, type ClaimBucket, type ClaimRef } from "./claims";
import { createEntry, deleteEntry, getEntry, photoKey } from "./entries";
import { setEntryNames } from "./people";
import { buildFriendJoinedEmail, dismissFriendNotice, listFriendNotices, notThem, savedBy, setFriendEmails } from "./friend-notices";
import { shareSet } from "./share-sets";
import { applyShareChoice, createShare, deleteShare, linkRecipientVisitor } from "./shares";

const url = process.env.TEST_DATABASE_URL;

/** An R2 stand-in that keeps objects in memory. */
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

describe.skipIf(!url)("Claim your sunsets (Phase 4g)", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const louise = `louise-${crypto.randomUUID()}`;
  const other = `other-${crypto.randomUUID()}`;
  const steve = `steve-${crypto.randomUUID()}`;
  const bob = `bob-${crypto.randomUUID()}`;
  const visitors: string[] = [];
  const placeId = 900_000_000 + Math.floor(Math.random() * 90_000_000);
  const { objects, bucket } = memoryBucket();

  let day = 0;
  /** A sunset of Louise's (or another owner's) with its photo in the bucket. */
  const sunset = async (userId = louise, title = `Sunset ${day}`) => {
    const id = crypto.randomUUID();
    day += 1;
    await createEntry(db, userId, id, {
      story: `The story of ${title}`,
      takenAt: new Date(Date.UTC(2026, 6, day, 3)),
      // Louise's exact spot, a little way from the town's point.
      location: { latitude: 33.1612, longitude: -117.3401 },
      photoWidth: 2560,
      photoHeight: 1440,
    });
    await db.update(schema.entries).set({ title, placeName: "Carlsbad, California", timeZone: "America/Los_Angeles" }).where(eq(schema.entries.id, id));
    for (const variant of ["display", "thumb"] as const) objects.set(photoKey(userId, id, variant), new TextEncoder().encode(`${id}-${variant}`).buffer);
    return id;
  };
  /** Shares it with a personal link for this name; returns the link. */
  const personalLink = async (entryId: string, name: string, userId = louise, includeVoice = false): Promise<ClaimRef & { kind: "share" }> => {
    const share = await createShare(db, userId, entryId, "America/Los_Angeles");
    const choice = await applyShareChoice(db, userId, share!.id, { recipient: name, includeVoice });
    return { kind: "share", shareId: share!.id, token: choice!.token! };
  };

  beforeAll(async () => {
    await db.insert(schema.users).values([
      { id: louise, name: "Louise", email: `${louise}@example.com` },
      { id: other, name: "Maria", email: `${other}@example.com` },
      { id: steve, name: "Steve", email: `${steve}@example.com` },
      { id: bob, name: "Bob", email: `${bob}@example.com` },
    ]);
    // The town copies are placed at (never Louise's exact location).
    await pool.query(
      "insert into places (id, name, region, country_code, country, population, time_zone, location) values ($1, 'Carlsbad', 'California', 'US', 'United States', 100000, 'America/Los_Angeles', ST_SetSRID(ST_MakePoint(-117.35, 33.158), 4326))",
      [placeId],
    );
  });

  afterAll(async () => {
    for (const id of [louise, other, steve, bob]) await pool.query("delete from users where id = $1", [id]);
    if (visitors.length) await pool.query("delete from reaction_visitors where id = any($1)", [visitors]);
    await pool.query("delete from places where id = $1", [placeId]);
    await pool.query("delete from admin_log where target_user_id = any($1)", [[steve, bob, louise]]);
    await pool.end();
  });

  it("brings every sunset the same owner shared with that name, and nobody else's", async () => {
    const a = await sunset();
    const b = await sunset();
    const c = await sunset();
    const linkA = await personalLink(a, "Steve");
    await personalLink(b, "steve"); // capital letters don't matter
    await personalLink(c, "Ana"); // someone else
    const elsewhere = await sunset(other);
    await personalLink(elsewhere, "Steve", other); // another owner's Steve

    const found = await findClaimable(db, linkA, null);
    expect(found?.ownerName).toBe("Louise");
    expect(found?.personName).toBe("Steve");
    expect(found?.items.map((i) => i.entryId).sort()).toEqual([a, b].sort());
    // Newest first.
    expect(found?.items[0].entryId).toBe(b);
    // The owner opening her own link is offered nothing.
    expect(await findClaimable(db, linkA, louise)).toBeNull();
    // A made-up token brings nothing.
    expect(await findClaimable(db, { ...linkA, token: "x".repeat(22) }, null)).toBeNull();
  });

  it("copies only the checked sunsets, as the person's own, without the exact location, names or score", async () => {
    const one = await sunset(louise, "Gold over the pier");
    const two = await sunset();
    const three = await sunset();
    await setEntryNames(db, louise, one, ["Bobby", "Steve2"]);
    const link = await personalLink(one, "Steve2");
    await personalLink(two, "Steve2");
    await personalLink(three, "Steve2");

    const result = await claimSunsets(db, bucket, steve, link, [one, three]);
    expect(result).toMatchObject({ added: 2, ownerName: "Louise", offered: 3, ownerId: louise });

    const copies = await db.select().from(schema.entries).where(and(eq(schema.entries.userId, steve), eq(schema.entries.copiedFromEntryId, one)));
    expect(copies).toHaveLength(1);
    const copy = copies[0];
    expect(copy.title).toBe("Gold over the pier");
    expect(copy.sharedByName).toBe("Louise");
    expect(copy.sharedStory).toBe("The story of Gold over the pier");
    expect(copy.story).toBeNull();
    expect(copy.placeName).toBe("Carlsbad, California");
    expect(copy.timeZone).toBe("America/Los_Angeles");
    expect(copy.level).toBeNull();
    // The town's point, never Louise's.
    expect(copy.location).toEqual({ x: -117.35, y: 33.158 });
    // No names and no score came with it.
    expect(await db.select().from(schema.entryPeople).where(eq(schema.entryPeople.entryId, copy.id))).toHaveLength(0);
    expect(await db.select().from(schema.entryScores).where(eq(schema.entryScores.entryId, copy.id))).toHaveLength(0);
    // Its own photo files.
    expect(objects.has(photoKey(steve, copy.id, "display"))).toBe(true);
    expect(objects.has(photoKey(steve, copy.id, "thumb"))).toBe(true);
    expect((await getEntry(db, steve, copy.id))?.copy).toEqual({ sharedByName: "Louise", sharedStory: "The story of Gold over the pier", addedStory: null, added: false });

    // The unchecked one stays unclaimed, so the right person can still claim it.
    const left = await findClaimable(db, link, bob);
    expect(left?.items.map((i) => i.entryId)).toEqual([two]);
    // Claiming again copies nothing twice.
    expect((await claimSunsets(db, bucket, steve, link, [one, two]))?.added).toBe(1);
    expect(await db.select().from(schema.entries).where(and(eq(schema.entries.userId, steve), eq(schema.entries.copiedFromEntryId, one)))).toHaveLength(1);
  });

  it("brings the owner's voice only when it was included, and what the person added", async () => {
    const voiced = await sunset();
    const link = await personalLink(voiced, "Steve3", louise, true);
    const [recipient] = await db.select().from(schema.shareRecipients).where(eq(schema.shareRecipients.token, link.token));
    const visitorId = crypto.randomUUID();
    visitors.push(visitorId);
    await db.insert(schema.reactionVisitors).values({ id: visitorId, name: "Steve" });
    await linkRecipientVisitor(db, recipient.id, visitorId);
    const ownerKey = `entries/${louise}/${voiced}/clips/c1.m4a`;
    const addedKey = `entries/${louise}/${voiced}/additions/a1.webm`;
    objects.set(ownerKey, new ArrayBuffer(10));
    objects.set(addedKey, new ArrayBuffer(20));
    await db.insert(schema.storyClips).values({ id: crypto.randomUUID(), entryId: voiced, userId: louise, r2Key: ownerKey, contentType: "audio/mp4", durationMs: 12_000, sizeBytes: 10 });
    await db.insert(schema.storyAdditions).values({
      id: crypto.randomUUID(),
      entryId: voiced,
      shareId: link.shareId,
      visitorId,
      body: "I remember the pelicans.",
      r2Key: addedKey,
      contentType: "audio/webm",
      durationMs: 8_000,
      sizeBytes: 20,
      sentAt: new Date(),
    });

    const result = await claimSunsets(db, bucket, steve, link, [voiced]);
    expect(result?.added).toBe(1);
    const [copy] = await db.select().from(schema.entries).where(and(eq(schema.entries.userId, steve), eq(schema.entries.copiedFromEntryId, voiced)));
    expect(copy.addedStory).toBe("I remember the pelicans.");
    const clips = await listCopiedClips(db, steve, copy.id);
    expect(clips.map((c) => c.role).sort()).toEqual(["added", "owner"]);
    for (const clip of clips) {
      expect(clip.r2Key.startsWith(`entries/${steve}/${copy.id}/copied/`)).toBe(true);
      expect(objects.has(clip.r2Key)).toBe(true);
    }

    const claim = await latestClaim(db, steve, 60_000);
    expect(claim).toEqual({ ownerName: "Louise", added: true, ids: [copy.id] });
  });

  it("leaves the voice out when it wasn't included", async () => {
    const quiet = await sunset();
    const link = await personalLink(quiet, "Steve4");
    const key = `entries/${louise}/${quiet}/clips/c2.m4a`;
    objects.set(key, new ArrayBuffer(10));
    await db.insert(schema.storyClips).values({ id: crypto.randomUUID(), entryId: quiet, userId: louise, r2Key: key, contentType: "audio/mp4", durationMs: 5_000, sizeBytes: 10 });
    await claimSunsets(db, bucket, bob, link, [quiet]);
    const [copy] = await db.select().from(schema.entries).where(and(eq(schema.entries.userId, bob), eq(schema.entries.copiedFromEntryId, quiet)));
    expect(await listCopiedClips(db, bob, copy.id)).toHaveLength(0);
  });

  it("a set link brings the set's sunsets, and once claimed they aren't offered to anyone else", async () => {
    const x = await sunset();
    const y = await sunset();
    await setEntryNames(db, louise, x, ["Steve5"]);
    await setEntryNames(db, louise, y, ["Steve5"]);
    const set = await shareSet(db, louise, { personName: "Steve5", entryIds: [x, y], includeVoice: false, timeZone: "America/Los_Angeles" });
    const ref: ClaimRef = { kind: "set", setId: set!.id };
    expect((await findClaimable(db, ref, null))?.items.map((i) => i.entryId).sort()).toEqual([x, y].sort());

    expect((await claimSunsets(db, bucket, steve, ref, [x, y]))?.added).toBe(2);
    const [claimed] = await db.select().from(schema.shareSets).where(eq(schema.shareSets.id, set!.id));
    expect(claimed.claimedUserId).toBe(steve);
    expect((await findClaimable(db, ref, bob))?.items).toEqual([]);
  });

  it("a stopped link brings nothing, and the owner deleting her sunset keeps the copy", async () => {
    const kept = await sunset();
    const link = await personalLink(kept, "Steve6");
    await claimSunsets(db, bucket, steve, link, [kept]);
    await deleteEntry(db, louise, kept);
    const [copy] = await db.select().from(schema.entries).where(and(eq(schema.entries.userId, steve), eq(schema.entries.sharedStory, `The story of Sunset ${day - 1}`)));
    expect(copy).toBeDefined();
    expect(copy.copiedFromEntryId).toBeNull();

    const stopped = await sunset();
    const stoppedLink = await personalLink(stopped, "Steve7");
    await deleteShare(db, louise, stopped);
    expect(await findClaimable(db, stoppedLink, null)).toBeNull();
  });

  it("None of these are mine copies nothing and tells the team", async () => {
    const notHis = await sunset();
    const link = await personalLink(notHis, "Steve8");
    await declineClaim(db, bob, link);
    const [row] = await db.select().from(schema.adminLog).where(and(eq(schema.adminLog.action, "claim_declined"), eq(schema.adminLog.targetUserId, bob)));
    expect(row.details).toEqual({ ownerId: louise, personName: "Steve8", sunsets: 1 });
    expect((await findClaimable(db, link, bob))?.items).toHaveLength(1);
  });

  it("tells the owner when someone starts a Journal with her sunsets: a card, \"saved it\", and one email", async () => {
    const maria = await (async () => {
      const id = `maria-${crypto.randomUUID()}`;
      await db.insert(schema.users).values({ id, name: "Maria Lopez", email: `${id}@example.com` });
      return id;
    })();
    try {
      const a = await sunset();
      const b = await sunset();
      const link = await personalLink(a, "Mari");
      await personalLink(b, "Mari");
      const result = await claimSunsets(db, bucket, maria, link, [a, b]);
      // The account's first name, not the name on the links; the links' name for Sunsets with.
      expect(result?.notice).toMatchObject({ friendName: "Maria Lopez", personName: "Mari", count: 2 });
      const cards = await listFriendNotices(db, louise);
      const card = cards.find((n) => n.id === result!.notice!.id);
      expect(card).toMatchObject({ friendName: "Maria Lopez", count: 2 });
      expect([a, b]).toContain(card!.photoEntryId);

      const saved = await savedBy(db, louise);
      expect(saved.get(a)).toEqual(["Maria Lopez"]);
      expect(saved.get(b)).toEqual(["Maria Lopez"]);

      const email = await buildFriendJoinedEmail(db, louise, card!, "https://example.com", "secret");
      expect(email?.subject).toBe("Maria Lopez started a Journal with your sunsets");
      expect(email?.text).toContain("Maria Lopez started a Journal with 2 of your sunsets together.");
      expect(email?.text).toContain("https://example.com/journal/people/Mari");
      expect(email?.text).toContain("/emails/off?u=");
      await setFriendEmails(db, louise, false);
      expect(await buildFriendJoinedEmail(db, louise, card!, "https://example.com", "secret")).toBeNull();
      await setFriendEmails(db, louise, true);

      // Not Maria?: the card goes and the team is told; the copies stay hers.
      expect(await notThem(db, louise, card!.id)).toBe(true);
      expect((await listFriendNotices(db, louise)).some((n) => n.id === card!.id)).toBe(false);
      const [log] = await db.select().from(schema.adminLog).where(and(eq(schema.adminLog.action, "claim_not_them"), eq(schema.adminLog.targetUserId, louise)));
      expect(log.details).toMatchObject({ friendUserId: maria, personName: "Mari", sunsets: 2 });
      expect((await savedBy(db, louise)).get(a)).toEqual(["Maria Lopez"]);
      // Someone else can't close her cards.
      expect(await dismissFriendNotice(db, steve, card!.id)).toBe(false);
    } finally {
      await pool.query("delete from users where id = $1", [maria]);
    }
  });

  it("makes no card when nothing was copied", async () => {
    const lone = await sunset();
    const link = await personalLink(lone, "Nobody9");
    const before = (await listFriendNotices(db, louise)).length;
    expect((await claimSunsets(db, bucket, bob, link, []))?.notice).toBeNull();
    expect(await listFriendNotices(db, louise)).toHaveLength(before);
  });
});
