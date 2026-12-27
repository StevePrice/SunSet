// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import { createEntry, deleteEntry } from "./entries";
import { createVisitor } from "./reactions";
import {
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
});
