// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { sendAddition } from "./additions";
import type { EmailMessage } from "./email";
import { createEntry } from "./entries";
import { setEntryNames } from "./people";
import { createVisitor, toggleReaction } from "./reactions";
import { DAY_MS, getResponseEmailSettings, sendResponseEmails, setResponseEmails } from "./response-emails";
import { closeEntryResponseCard, hasNewResponses, listResponseNotices, markEntryResponsesSeen, responseTags } from "./responses";
import { closeSetReplyCard, markSetRepliesSeen, resolveSetVisitor, shareSet, toggleSetReaction } from "./share-sets";
import { createShare } from "./shares";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("knowing when someone responds (PRD 6.9b)", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const owners: string[] = [];
  const visitors: string[] = [];

  /** A new owner, so each test starts with nothing new. */
  const owner = async (name = "Louise") => {
    const id = `owner-${crypto.randomUUID()}`;
    owners.push(id);
    await db.insert(schema.users).values({ id, name, email: `${id}@example.com` });
    return id;
  };
  const visitor = async (name: string | null) => {
    const id = await createVisitor(db, name);
    visitors.push(id);
    return id;
  };
  const sharedSunset = async (userId: string, title: string, names: string[] = []) => {
    const entryId = crypto.randomUUID();
    await createEntry(db, userId, entryId, { story: "Gold over the bay", takenAt: null, location: null, photoWidth: 2560, photoHeight: 1440 });
    await db.update(schema.entries).set({ title }).where(eq(schema.entries.id, entryId));
    if (names.length) await setEntryNames(db, userId, entryId, names);
    const share = (await createShare(db, userId, entryId, "UTC"))!;
    return { entryId, shareId: share.id };
  };

  afterAll(async () => {
    for (const id of owners) await pool.query("delete from users where id = $1", [id]);
    if (visitors.length) await pool.query("delete from reaction_visitors where id = any($1)", [visitors]);
    await pool.query("delete from rate_limits where key like any($1)", [visitors.map((v) => `%${v}%`)]);
    await pool.end();
  });

  it("shows a friend's reactions and words as new until the sunset is opened", async () => {
    const louise = await owner();
    const { entryId, shareId } = await sharedSunset(louise, "Lone Trees After the Fire");
    expect(await hasNewResponses(db, louise)).toBe(false);

    const steve = await visitor("Steve");
    await toggleReaction(db, shareId, steve, "love");
    await sendAddition(db, shareId, steve, { text: "Best night of the trip", spoken: false });

    const [notice] = await listResponseNotices(db, louise);
    expect(notice).toMatchObject({
      target: { kind: "entry", entryId },
      photoPath: `/s/${shareId}/photo`,
      title: "Lone Trees After the Fire",
      thing: "sunset",
      responders: [{ name: "Steve", kinds: ["love"], added: true, noted: false }],
      cardOpen: true,
    });
    expect(await hasNewResponses(db, louise)).toBe(true);
    expect(responseTags([notice]).get(entryId)).toEqual(notice.responders);

    await markEntryResponsesSeen(db, louise, entryId);
    expect(await listResponseNotices(db, louise)).toEqual([]);
    expect(await hasNewResponses(db, louise)).toBe(false);
  });

  it("forgets a reaction a friend takes back", async () => {
    const louise = await owner();
    const { shareId } = await sharedSunset(louise, "Taken back");
    const maria = await visitor("Maria");
    await toggleReaction(db, shareId, maria, "wow");
    await toggleReaction(db, shareId, maria, "wow");
    expect(await listResponseNotices(db, louise)).toEqual([]);
  });

  it("closes the card with × but keeps the tag, until something newer comes in", async () => {
    const louise = await owner();
    const { entryId, shareId } = await sharedSunset(louise, "Closed card");
    await toggleReaction(db, shareId, await visitor("Steve"), "hugs");
    await closeEntryResponseCard(db, louise, entryId);

    const [closed] = await listResponseNotices(db, louise);
    expect(closed.cardOpen).toBe(false);
    expect(await hasNewResponses(db, louise)).toBe(true);

    await toggleReaction(db, shareId, await visitor("Maria"), "love");
    const [reopened] = await listResponseNotices(db, louise);
    expect(reopened.cardOpen).toBe(true);
    expect(reopened.responders.map((r) => r.name)).toEqual(["Steve", "Maria"]);
  });

  it("lists sunsets newest first, and never another owner's", async () => {
    const louise = await owner();
    const bob = await owner("Bob");
    const first = await sharedSunset(louise, "First");
    const second = await sharedSunset(louise, "Second");
    const bobs = await sharedSunset(bob, "Bob's");
    await toggleReaction(db, first.shareId, await visitor("Steve"), "love");
    await toggleReaction(db, bobs.shareId, await visitor("Steve"), "love");
    await toggleReaction(db, second.shareId, await visitor("Maria"), "wow");

    const notices = await listResponseNotices(db, louise);
    expect(notices.map((n) => n.title)).toEqual(["Second", "First"]);
  });

  it("covers replies to a set, until Sunsets with [Name] is opened", async () => {
    const louise = await owner();
    const { entryId } = await sharedSunset(louise, "Together", ["Steve"]);
    const set = (await shareSet(db, louise, { personName: "Steve", entryIds: [entryId], includeVoice: false, timeZone: "UTC" }))!;
    const steve = await resolveSetVisitor(db, set.id, null);
    if (steve.status !== "ok") throw new Error("set not live");
    visitors.push(steve.visitorId);
    await toggleSetReaction(db, set.id, steve.visitorId, "wish");

    const [notice] = await listResponseNotices(db, louise);
    expect(notice).toMatchObject({
      target: { kind: "set", setId: set.id, personName: "Steve" },
      photoEntryId: entryId,
      photoPath: `/s/set/${set.id}/photo/${entryId}`,
      thing: "sunsets",
      responders: [{ name: "Steve", kinds: ["wish"] }],
    });

    await closeSetReplyCard(db, louise, set.id);
    expect((await listResponseNotices(db, louise))[0].cardOpen).toBe(false);
    await markSetRepliesSeen(db, louise, "steve");
    expect(await listResponseNotices(db, louise)).toEqual([]);
  });

  describe("the daily email", () => {
    const origin = "https://www.sunsetsoulstories.com";
    const run = async () => {
      const sent: EmailMessage[] = [];
      await sendResponseEmails(db, { origin, secret: "test-secret", send: async (m) => void sent.push(m) });
      return sent;
    };
    /** Only this owner's emails (other tests' owners may be due too). */
    const to = (sent: EmailMessage[], userId: string) => sent.filter((m) => m.to === `${userId}@example.com`);
    /** Time passes for one owner: every time stored for them and their responses moves back. */
    const passes = async (userId: string, ms: number) => {
      const by = `${ms} milliseconds`;
      await pool.query(
        `update users set response_email_sent_at = response_email_sent_at - $2::interval,
           response_emails_through = response_emails_through - $2::interval,
           response_email_asked_at = response_email_asked_at - $2::interval where id = $1`,
        [userId, by],
      );
      await pool.query("update entries set responses_seen_at = responses_seen_at - $2::interval where user_id = $1", [userId, by]);
      await pool.query("update reactions set created_at = created_at - $2::interval where entry_id in (select id from entries where user_id = $1)", [userId, by]);
      await pool.query("update reaction_notes set updated_at = updated_at - $2::interval where entry_id in (select id from entries where user_id = $1)", [userId, by]);
      await pool.query("update story_additions set sent_at = sent_at - $2::interval where entry_id in (select id from entries where user_id = $1)", [userId, by]);
    };
    const HOUR = 60 * 60 * 1000;

    it("is off until the person says yes, and covers only what came in after", async () => {
      const louise = await owner();
      const { shareId } = await sharedSunset(louise, "Before yes");
      expect(await getResponseEmailSettings(db, louise)).toEqual({ on: false, asked: false });

      await toggleReaction(db, shareId, await visitor("Steve"), "love");
      await passes(louise, HOUR);
      expect(to(await run(), louise)).toEqual([]);

      await setResponseEmails(db, louise, true);
      expect(await getResponseEmailSettings(db, louise)).toEqual({ on: true, asked: true });
      await passes(louise, HOUR);
      // Steve's reaction came before the yes.
      expect(to(await run(), louise)).toEqual([]);
    });

    it("sends one email a day at most, about what wasn't seen in the app", async () => {
      const louise = await owner();
      await setResponseEmails(db, louise, true);
      const { entryId, shareId } = await sharedSunset(louise, "Lone Trees After the Fire");
      const steve = await visitor("Steve");
      await toggleReaction(db, shareId, steve, "love");
      await sendAddition(db, shareId, steve, { text: "What a night", spoken: false });

      // Too soon: a friend may still be writing.
      expect(to(await run(), louise)).toEqual([]);

      await passes(louise, 15 * 60 * 1000);
      const [email] = to(await run(), louise);
      expect(email.subject).toBe("Steve loved your sunset");
      expect(email.text).toContain("Steve also added to the story.");
      expect(email.text).toContain(`${origin}/journal/${entryId}/afterglow`);
      expect(email.text).toContain(`${origin}/emails/off?u=${louise}`);
      expect(email.html).toContain(`${origin}/s/${shareId}/photo`);

      // More comes in the same day: no second email until a day has passed, and then only the new.
      await toggleReaction(db, shareId, await visitor("Maria"), "wow");
      await passes(louise, 2 * HOUR);
      expect(to(await run(), louise)).toEqual([]);
      await passes(louise, DAY_MS);
      const [next] = to(await run(), louise);
      expect(next.subject).toBe("Maria said Wow! to your sunset");

      // Seen in the app before the email was due: nothing to send.
      await toggleReaction(db, shareId, await visitor("Ana"), "hugs");
      await markEntryResponsesSeen(db, louise, entryId);
      await passes(louise, DAY_MS + HOUR);
      expect(to(await run(), louise)).toEqual([]);
    });

    it("stops when turned off", async () => {
      const louise = await owner();
      await setResponseEmails(db, louise, true);
      const { shareId } = await sharedSunset(louise, "Turned off");
      await toggleReaction(db, shareId, await visitor("Steve"), "love");
      await setResponseEmails(db, louise, false);
      await passes(louise, HOUR);
      expect(to(await run(), louise)).toEqual([]);
      expect(await getResponseEmailSettings(db, louise)).toEqual({ on: false, asked: true });
    });
  });
});
