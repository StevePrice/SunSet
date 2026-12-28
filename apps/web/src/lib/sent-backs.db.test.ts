// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import { createEntry, deleteEntry } from "./entries";
import { createVisitor } from "./reactions";
import {
  closeSentBackNotice,
  deleteSentBack,
  getSentBack,
  listSentBackNotices,
  listSentToYou,
  markSentBacksSeen,
  newSentBackCount,
  sendSentBackEmails,
  sentBackPhotoKey,
  sentBacksForEntry,
  toggleSentBackReaction,
  canSendBack,
  planSendBack,
  planSentBackClip,
  runSafetyCheck,
  saveSentBack,
  saveSentBackClip,
  SENT_BACKS_PER_DAY,
  sentBackToday,
  setSentBackTranscript,
} from "./sent-backs";
import { createShare, deleteShare } from "./shares";
import { DAILY_AI_LIMIT } from "./story/sessions";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Send Louise a sunset (Phase 4g step 5)", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const louise = `louise-${crypto.randomUUID()}`;
  const visitors: string[] = [];
  const visitor = async (name: string | null = "Steve") => {
    const id = await createVisitor(db, name);
    visitors.push(id);
    return id;
  };
  const sharedEntry = async () => {
    const entryId = crypto.randomUUID();
    await createEntry(db, louise, entryId, { story: "Gold over the bay", takenAt: null, location: null, photoWidth: 2560, photoHeight: 1440 });
    const share = (await createShare(db, louise, entryId, "UTC"))!;
    return { entryId, shareId: share.id };
  };
  const input = (overrides: Partial<Parameters<typeof saveSentBack>[4]> = {}) => ({
    photo: { r2Key: "entries/x/sent-backs/y/display.jpg", width: 2560, height: 1920 },
    text: "From the pier, after work.",
    spoken: false,
    takenAt: new Date("2026-12-20T17:02:00Z"),
    timeZone: "America/Los_Angeles",
    ...overrides,
  });
  const send = async (shareId: string, visitorId: string, overrides = {}, now = new Date()) => {
    const planned = await planSendBack(db, shareId, visitorId, now);
    if (planned.status !== "ok") return planned;
    return saveSentBack(db, shareId, visitorId, planned.plan, input(overrides), now);
  };
  const rows = (visitorId: string) => db.select().from(schema.sentBacks).where(eq(schema.sentBacks.visitorId, visitorId));

  beforeAll(async () => {
    await db.insert(schema.users).values({ id: louise, name: "Louise", email: `${louise}@example.com` });
  });

  afterAll(async () => {
    await pool.query("delete from users where id = $1", [louise]);
    if (visitors.length) await pool.query("delete from reaction_visitors where id = any($1)", [visitors]);
    await pool.end();
  });

  it("keeps the sunset, its story and the time it was taken, under the friend's name, for the owner", async () => {
    const { entryId, shareId } = await sharedEntry();
    const steve = await visitor();
    expect(await send(shareId, steve)).toEqual({ status: "ok", spoken: false, droppedKey: null });
    const [row] = await rows(steve);
    expect(row).toMatchObject({
      ownerUserId: louise,
      shareId,
      entryId,
      name: "Steve",
      storyText: "From the pier, after work.",
      photoWidth: 2560,
      timeZone: "America/Los_Angeles",
      clipR2Key: null,
    });
    expect(row.takenAt?.toISOString()).toBe("2026-12-20T17:02:00.000Z");
    expect(row.sentAt).not.toBeNull();
  });

  it("allows four a day for each friend, then 'You can send more tomorrow'", async () => {
    const { shareId } = await sharedEntry();
    const steve = await visitor();
    const now = new Date();
    for (let i = 0; i < SENT_BACKS_PER_DAY; i++) expect((await send(shareId, steve, {}, now)).status).toBe("ok");
    expect(await sentBackToday(db, steve, now)).toBe(SENT_BACKS_PER_DAY);
    expect(await canSendBack(db, steve, now)).toBe(false);
    expect(await send(shareId, steve, {}, now)).toEqual({ status: "limit" });
    // A day later they can send again; a different friend never could be held back.
    expect(await canSendBack(db, steve, new Date(now.getTime() + 24 * 60 * 60 * 1000 + 1000))).toBe(true);
    expect(await canSendBack(db, await visitor("Maria"), now)).toBe(true);
    expect(await canSendBack(db, null, now)).toBe(true);
  });

  it("keeps a recording made before Send with the sunset, or drops it when they chose to type", async () => {
    const { shareId } = await sharedEntry();
    const steve = await visitor(null);
    const plan = (await planSentBackClip(db, shareId, steve, "m4a"))!;
    expect(plan.r2Key).toMatch(new RegExp(`^entries/${louise}/sent-backs/${plan.id}/voice\\.`));
    expect(await saveSentBackClip(db, shareId, steve, { id: plan.id, r2Key: plan.r2Key, contentType: "audio/mp4", durationMs: 41_000, sizeBytes: 900 })).toEqual({ oldKey: null });
    await setSentBackTranscript(db, shareId, steve, plan.r2Key, "the pier after work");
    // Not sent yet: it doesn't count against the day's four.
    expect(await sentBackToday(db, steve)).toBe(0);

    // Record again: the same unsent reply, the earlier clip to delete.
    const again = (await planSentBackClip(db, shareId, steve, "m4a"))!;
    expect(again.id).toBe(plan.id);
    expect(await saveSentBackClip(db, shareId, steve, { id: again.id, r2Key: again.r2Key, contentType: "audio/mp4", durationMs: 30_000, sizeBytes: 800 })).toEqual({
      oldKey: plan.r2Key,
    });

    expect(await send(shareId, steve, { spoken: true })).toEqual({ status: "ok", spoken: true, droppedKey: null });
    const [row] = await rows(steve);
    expect(row).toMatchObject({ id: plan.id, clipR2Key: again.r2Key, clipDurationMs: 30_000 });

    // A second sunset, recorded and then typed instead: the recording goes.
    const third = (await planSentBackClip(db, shareId, steve, "webm"))!;
    expect(third.id).not.toBe(plan.id);
    await saveSentBackClip(db, shareId, steve, { id: third.id, r2Key: third.r2Key, contentType: "audio/webm", durationMs: 5_000, sizeBytes: 100 });
    expect(await send(shareId, steve, { spoken: false })).toEqual({ status: "ok", spoken: false, droppedKey: third.r2Key });
    const kept = (await rows(steve)).find((r) => r.id === third.id)!;
    expect(kept).toMatchObject({ clipR2Key: null, transcript: null });
  });

  it("can't be sent on a stopped link, and stays when the owner deletes the sunset", async () => {
    const { entryId, shareId } = await sharedEntry();
    const steve = await visitor();
    await send(shareId, steve);
    await deleteEntry(db, louise, entryId);
    const [row] = await rows(steve);
    expect(row).toMatchObject({ entryId: null, ownerUserId: louise });

    const other = await sharedEntry();
    await deleteShare(db, louise, other.entryId);
    expect(await planSendBack(db, other.shareId, steve)).toEqual({ status: "not_found" });
    expect(await planSentBackClip(db, other.shareId, steve, "m4a")).toBeNull();
  });

  it("runs the safety check on the owner's daily AI limit", async () => {
    const owner = `owner-${crypto.randomUUID()}`;
    await db.insert(schema.users).values({ id: owner, name: "Owner", email: `${owner}@example.com` });
    try {
      const pass = vi.fn(async () => ({ verdict: "ok" as const, usage: { inputTokens: 900, outputTokens: 20 } }));
      expect(await runSafetyCheck(db, owner, pass)).toBe("ok");
      const fail = vi.fn(async () => ({ verdict: "rejected" as const, usage: null }));
      expect(await runSafetyCheck(db, owner, fail)).toBe("rejected");
      const broken = vi.fn(async (): Promise<{ verdict: "ok"; usage: null }> => {
        throw new Error("down");
      });
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect(await runSafetyCheck(db, owner, broken)).toBe("failed");
      const { rows: calls } = await pool.query("select kind from ai_calls where user_id = $1", [owner]);
      expect(calls.map((c) => c.kind)).toEqual(["sent_back_check", "sent_back_check", "sent_back_check"]);

      await pool.query(
        "insert into ai_calls (id, user_id, kind) select gen_random_uuid()::text, $1, 'question' from generate_series(1, $2)",
        [owner, DAILY_AI_LIMIT],
      );
      const notRun = vi.fn(async () => ({ verdict: "ok" as const, usage: null }));
      expect(await runSafetyCheck(db, owner, notRun)).toBe("limited");
      expect(notRun).not.toHaveBeenCalled();
    } finally {
      await pool.query("delete from users where id = $1", [owner]);
    }
  });

  describe("receiving it (step 6)", () => {
    const owner = `owner-${crypto.randomUUID()}`;
    const entryFor = async () => {
      const entryId = crypto.randomUUID();
      await createEntry(db, owner, entryId, { story: "Pink over the hills", takenAt: null, location: null, photoWidth: 2560, photoHeight: 1440 });
      await db.update(schema.entries).set({ title: "Pink Hills" }).where(eq(schema.entries.id, entryId));
      const share = (await createShare(db, owner, entryId, "UTC"))!;
      return { entryId, shareId: share.id };
    };
    const sendAt = async (shareId: string, visitorId: string, at: Date, overrides = {}) => {
      const planned = await planSendBack(db, shareId, visitorId, at);
      if (planned.status !== "ok") throw new Error(planned.status);
      await saveSentBack(db, shareId, visitorId, planned.plan, { ...input(overrides), photo: { r2Key: `entries/${owner}/sent-backs/${planned.plan.id}/display.jpg`, width: 800, height: 600 } }, at);
      return planned.plan.id;
    };

    beforeAll(async () => {
      await db.insert(schema.users).values({ id: owner, name: "Owner", email: `${owner}@example.com` });
    });
    afterAll(async () => {
      await pool.query("delete from users where id = $1", [owner]);
    });

    it("shows on From your friends and Sent to you, new until opened, one Journal card per friend per day", async () => {
      const { entryId, shareId } = await entryFor();
      const steve = await visitor("Steve");
      const maria = await visitor("Maria");
      const day = new Date("2026-12-20T15:00:00Z");
      const first = await sendAt(shareId, steve, day);
      const second = await sendAt(shareId, steve, new Date(day.getTime() + 60_000), { text: "And the next night." });
      const third = await sendAt(shareId, maria, new Date(day.getTime() + 120_000));
      // Not sent yet: not shown.
      const draft = await visitor("Draft");
      await planSentBackClip(db, shareId, draft, "m4a").then((p) =>
        saveSentBackClip(db, shareId, draft, { id: p!.id, r2Key: p!.r2Key, contentType: "audio/mp4", durationMs: 1000, sizeBytes: 10 }),
      );

      const list = await listSentToYou(db, owner);
      expect(list.map((s) => s.id)).toEqual([third, second, first]);
      expect(list[1]).toMatchObject({ name: "Steve", storyText: "And the next night.", isNew: true, entry: { id: entryId, title: "Pink Hills" }, reactions: [] });
      expect((await sentBacksForEntry(db, owner, entryId)).length).toBe(3);
      expect(await newSentBackCount(db, owner)).toBe(3);

      const cards = await listSentBackNotices(db, owner);
      expect(cards.map((c) => [c.name, c.count])).toEqual([
        ["Maria", 1],
        ["Steve", 2],
      ]);
      expect(cards[1].newest.id).toBe(second);

      // × closes Steve's card; his sunsets stay new in Sent to you.
      expect(await closeSentBackNotice(db, owner, cards[1].ids)).toBe(true);
      expect((await listSentBackNotices(db, owner)).map((c) => c.name)).toEqual(["Maria"]);
      expect(await newSentBackCount(db, owner)).toBe(3);
      // Opening Maria's: no longer new, and her card goes.
      await markSentBacksSeen(db, owner, [third]);
      expect(await listSentBackNotices(db, owner)).toEqual([]);
      expect(await newSentBackCount(db, owner)).toBe(2);

      // Someone else never sees them.
      expect(await listSentToYou(db, louise)).not.toContainEqual(expect.objectContaining({ id: first }));
      expect(await getSentBack(db, louise, first)).toBeNull();
      expect(await sentBackPhotoKey(db, louise, first, "display")).toBeNull();
    });

    it("lets the owner react and delete, and keeps it in Sent to you when the sunset it was for is deleted", async () => {
      const { entryId, shareId } = await entryFor();
      const steve = await visitor("Steve");
      const id = await sendAt(shareId, steve, new Date());
      expect(await toggleSentBackReaction(db, owner, id, "love")).toEqual(["love"]);
      expect(await toggleSentBackReaction(db, owner, id, "wow")).toEqual(["love", "wow"]);
      expect(await toggleSentBackReaction(db, owner, id, "love")).toEqual(["wow"]);
      expect(await toggleSentBackReaction(db, louise, id, "love")).toBeNull();

      await deleteEntry(db, owner, entryId);
      expect(await getSentBack(db, owner, id)).toMatchObject({ entry: null, reactions: ["wow"] });
      expect(await sentBackPhotoKey(db, owner, id, "thumb")).toBe(`entries/${owner}/sent-backs/${id}/thumb.jpg`);

      expect(await deleteSentBack(db, louise, id)).toBeNull();
      expect(await deleteSentBack(db, owner, id)).toEqual([`entries/${owner}/sent-backs/${id}/display.jpg`, `entries/${owner}/sent-backs/${id}/thumb.jpg`]);
      expect(await getSentBack(db, owner, id)).toBeNull();
      expect(await deleteSentBack(db, owner, id)).toBeNull();
    });

    it("emails the owner once a day, however many come, and not at all with the friend emails off", async () => {
      await pool.query("update sent_backs set emailed_at = now() - interval '2 days' where owner_user_id = $1", [owner]);
      const { shareId } = await entryFor();
      const steve = await visitor("Steve");
      const start = new Date(Date.now() - 60 * 60 * 1000);
      await sendAt(shareId, steve, start, { text: "First line.\nSecond line." });
      await sendAt(shareId, steve, new Date(start.getTime() + 60_000));
      const sent: { to: string; subject: string; html: string }[] = [];
      const options = { origin: "https://example.test", secret: "test-secret", send: async (m: { to: string; subject: string; html: string }) => void sent.push(m) };

      // A day since the last one: one email for both.
      const run1 = await sendSentBackEmails(db, { ...options, now: new Date() });
      const mine = sent.filter((m) => m.to === `${owner}@example.com`);
      expect(run1.failed).toBe(0);
      expect(mine.map((m) => m.subject)).toEqual(["Steve sent you 2 sunsets"]);
      expect(mine[0].html).toContain("/api/sent-backs/");
      expect(mine[0].html).toContain("See your sunsets");

      // Another arrives: no second email the same day.
      await sendAt(shareId, steve, new Date(start.getTime() + 120_000));
      await sendSentBackEmails(db, { ...options, now: new Date() });
      expect(sent.filter((m) => m.to === `${owner}@example.com`).length).toBe(1);

      // Turned off: not emailed, and not later either.
      await pool.query("update sent_backs set emailed_at = now() - interval '2 days' where owner_user_id = $1 and emailed_at is not null", [owner]);
      await pool.query("update users set friend_emails = false where id = $1", [owner]);
      await sendSentBackEmails(db, { ...options, now: new Date() });
      expect(sent.filter((m) => m.to === `${owner}@example.com`).length).toBe(1);
      const { rows } = await pool.query("select count(*)::int as n from sent_backs where owner_user_id = $1 and sent_at is not null and emailed_at is null", [owner]);
      expect(rows[0].n).toBe(0);
    });
  });
});
