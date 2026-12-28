// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { readFileSync } from "node:fs";
import { SCORER_VERSION } from "@sunset/scoring";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import { createEntry, deleteEntry } from "./entries";
import {
  askToLookAgain,
  blockPoster,
  closeExploreReactionCard,
  hidePost,
  keepPost,
  listForReview,
  reviewCount,
  reportPost,
  explorePhoto,
  getExplorePost,
  getOwnPost,
  listExplore,
  markExploreReactionsSeen,
  oldChildHolds,
  recheckChildHold,
  postToExplore,
  removeFromExplore,
  setExploreReaction,
  type ChildCheckResult,
} from "./explore";
import { setEntryNames } from "./people";
import { listResponseNotices, responseTags } from "./responses";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Explore (PRD 6.14)", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const people: string[] = [];

  const person = async (name: string) => {
    const id = `explore-${crypto.randomUUID()}`;
    people.push(id);
    await db.insert(schema.users).values({ id, name, email: `${id}@example.com` });
    return id;
  };

  /** A sunset, scored by the scorer as it would be (or not yet scored). */
  const sunset = async (
    userId: string,
    options: { story?: string | null; score?: "done" | "pending" | "not_sunset" | "failed"; flag?: string | null; hasPeople?: boolean } = {},
  ) => {
    const entryId = crypto.randomUUID();
    await createEntry(db, userId, entryId, {
      story: options.story === undefined ? "Gold over the pier" : options.story,
      takenAt: null,
      location: null,
      photoWidth: 2560,
      photoHeight: 1440,
    });
    await db
      .update(schema.entries)
      .set({ title: "Lone Trees After the Fire", placeName: "Carlsbad, California", hasPeople: options.hasPeople ?? false })
      .where(eq(schema.entries.id, entryId));
    const score = options.score ?? "done";
    const flag = options.flag === undefined ? "none" : options.flag;
    await db.insert(schema.entryScores).values({
      entryId,
      scorerVersion: SCORER_VERSION,
      status: score,
      details: flag === null ? {} : { scene: { content_flag: flag } },
    });
    return entryId;
  };

  const noChild = vi.fn(async (): Promise<ChildCheckResult> => "none");
  const post = (userId: string, entryId: string, options: Partial<{ withStory: boolean; noChildren: boolean }> = {}, check: () => Promise<ChildCheckResult> = noChild) =>
    postToExplore(db, userId, entryId, { withStory: true, noChildren: false, ...options }, check);

  afterAll(async () => {
    for (const id of people) await pool.query("delete from users where id = $1", [id]);
    await pool.end();
  });

  it("posts a sunset that passes the checks, newest first, with the first name and town only", async () => {
    const louise = await person("Louise Price");
    const viewer = await person("Maria");
    const first = await sunset(louise);
    const second = await sunset(louise, { story: "Second story" });
    expect(await post(louise, first)).toMatchObject({ status: "posted", people: false });
    expect(await post(louise, second, { withStory: false })).toMatchObject({ status: "posted" });

    const { items } = await listExplore(db, viewer, 100);
    const mine = items.filter((i) => i.ownerId === louise);
    expect(mine.map((i) => i.entryId)).toEqual([second, first]);
    expect(mine[1]).toMatchObject({ firstName: "Louise", placeName: "Carlsbad, California", title: "Lone Trees After the Fire", story: "Gold over the pier" });
    // Left out: the story isn't shown.
    expect(mine[0].story).toBeNull();
    expect(Object.keys(mine[0])).not.toContain("location");
  });

  it("pages ten at a time, and says when there are more", async () => {
    const steve = await person("Steve");
    for (let i = 0; i < 3; i++) await post(steve, await sunset(steve));
    const { items, more } = await listExplore(db, steve, 2);
    expect(items).toHaveLength(2);
    expect(more).toBe(true);
  });

  it("holds back a photo that isn't a sunset, isn't safe, or couldn't be checked, with its reason", async () => {
    const louise = await person("Louise");
    expect(await post(louise, await sunset(louise, { score: "not_sunset" }))).toEqual({ status: "held", reason: "not_sunset" });
    expect(await post(louise, await sunset(louise, { flag: "violent" }))).toEqual({ status: "held", reason: "unsafe" });
    expect(await post(louise, await sunset(louise, { score: "failed" }))).toEqual({ status: "held", reason: "unchecked" });
    // A score from before the safety flag existed: Louise and Steve look.
    expect(await post(louise, await sunset(louise, { flag: null }))).toEqual({ status: "held", reason: "unchecked" });
    // Still being scored: nothing is saved, try again.
    const pending = await sunset(louise, { score: "pending" });
    expect(await post(louise, pending)).toEqual({ status: "checking" });
    expect(await getOwnPost(db, louise, pending)).toBeNull();
    expect((await listExplore(db, louise, 100)).items.filter((i) => i.ownerId === louise)).toEqual([]);
  });

  it("holds back a photo that may show a child, runs the child check once, and lets the owner ask to look again", async () => {
    const louise = await person("Louise");
    const entryId = await sunset(louise, { hasPeople: true });
    const maybeChild = vi.fn(async (): Promise<ChildCheckResult> => "child");
    expect(await post(louise, entryId, {}, maybeChild)).toEqual({ status: "held", reason: "child" });
    // Confirming no children doesn't get past the AI; it isn't asked again.
    expect(await post(louise, entryId, { noChildren: true }, maybeChild)).toEqual({ status: "held", reason: "child" });
    expect(maybeChild).toHaveBeenCalledTimes(1);

    expect(await askToLookAgain(db, louise, entryId)).toBe(true);
    expect((await getOwnPost(db, louise, entryId))?.lookAgainAt).toBeInstanceOf(Date);
    expect((await listExplore(db, louise, 100)).items.some((i) => i.entryId === entryId)).toBe(false);
  });

  it("checks a photo the first child check held back again (#95), and only a child keeps it held", async () => {
    const louise = await person("Louise");
    const steve = await person("Steve");
    // As the first check left them: held for a child, with "possible" on the sunset.
    const heldByOldCheck = async (userId: string, options: { hasPeople?: boolean } = {}) => {
      const entryId = await sunset(userId, options);
      await post(userId, entryId, {}, async () => "child");
      await db.update(schema.entries).set({ childCheck: "possible" }).where(eq(schema.entries.id, entryId));
      return entryId;
    };
    const empty = await heldByOldCheck(louise);
    const withPeople = await heldByOldCheck(louise, { hasPeople: true });
    const child = await heldByOldCheck(steve, { hasPeople: true });
    const broken = await heldByOldCheck(steve);
    const fresh = await sunset(louise, { hasPeople: true });
    await post(louise, fresh, {}, async () => "child");

    const waiting = (await oldChildHolds(db)).filter((h) => [louise, steve].includes(h.userId));
    expect(waiting.map((h) => h.entryId).sort()).toEqual([empty, withPeople, child, broken].sort());
    const holdFor = (entryId: string) => waiting.find((h) => h.entryId === entryId)!;

    // Nobody in it: on Explore, as the owner asked.
    expect(await recheckChildHold(db, holdFor(empty), async () => "none")).toBe("posted");
    expect((await getOwnPost(db, louise, empty))?.status).toBe("live");
    // People in it: the hold is lifted, and posting again asks the owner about children.
    expect(await recheckChildHold(db, holdFor(withPeople), async () => "none")).toBe("lifted");
    expect(await getOwnPost(db, louise, withPeople)).toBeNull();
    const again = vi.fn(async (): Promise<ChildCheckResult> => "none");
    expect(await post(louise, withPeople, {}, again)).toEqual({ status: "confirm_people" });
    expect(again).not.toHaveBeenCalled();
    // Still a child: stays held, and isn't checked again.
    expect(await recheckChildHold(db, holdFor(child), async () => "child")).toBe("held");
    expect((await getOwnPost(db, steve, child))?.status).toBe("held");
    // The check couldn't run: nothing changes, and it's still waiting.
    await expect(recheckChildHold(db, holdFor(broken), async () => Promise.reject(new Error("down")))).rejects.toThrow("down");
    expect((await oldChildHolds(db)).map((h) => h.entryId).filter((id) => [empty, withPeople, child, fresh].includes(id))).toEqual([]);
    expect((await oldChildHolds(db)).some((h) => h.entryId === broken)).toBe(true);
  });

  it("checks again, when posting, a sunset the first child check marked", async () => {
    const louise = await person("Louise");
    const entryId = await sunset(louise);
    await db.update(schema.entries).set({ childCheck: "possible" }).where(eq(schema.entries.id, entryId));
    expect(await post(louise, entryId, {}, async () => "none")).toMatchObject({ status: "posted" });
  });

  it("saves nothing when the child check can't run", async () => {
    const louise = await person("Louise");
    const entryId = await sunset(louise);
    const broken = vi.fn(async (): Promise<ChildCheckResult> => {
      throw new Error("down");
    });
    expect(await post(louise, entryId, {}, broken)).toEqual({ status: "try_again" });
    expect(await getOwnPost(db, louise, entryId)).toBeNull();
  });

  it("asks the owner to confirm there are no children when there are people in the photo", async () => {
    const louise = await person("Louise");
    const seen = await sunset(louise, { hasPeople: true });
    expect(await post(louise, seen)).toEqual({ status: "confirm_people" });
    expect(await getOwnPost(db, louise, seen)).toBeNull();
    expect(await post(louise, seen, { noChildren: true })).toMatchObject({ status: "posted", people: true });

    // Names the owner added count as people too.
    const named = await sunset(louise);
    await setEntryNames(db, louise, named, ["Steve"]);
    expect(await post(louise, named)).toEqual({ status: "confirm_people" });
  });

  it("never posts a friend's copy, and a sunset Louise and Steve hid stays hidden", async () => {
    const louise = await person("Louise");
    const copy = await sunset(louise);
    await db.update(schema.entries).set({ copiedAt: new Date() }).where(eq(schema.entries.id, copy));
    expect(await post(louise, copy)).toEqual({ status: "not_allowed" });

    const hidden = await sunset(louise);
    await post(louise, hidden);
    await db.update(schema.explorePosts).set({ status: "hidden" }).where(eq(schema.explorePosts.entryId, hidden));
    expect(await removeFromExplore(db, louise, hidden)).toBe(false);
    expect(await post(louise, hidden)).toEqual({ status: "not_allowed" });
  });

  it("only lets the owner post or remove their own sunset", async () => {
    const louise = await person("Louise");
    const steve = await person("Steve");
    const entryId = await sunset(louise);
    expect(await post(steve, entryId)).toEqual({ status: "not_found" });
    await post(louise, entryId);
    expect(await removeFromExplore(db, steve, entryId)).toBe(false);
    expect((await getOwnPost(db, louise, entryId))?.status).toBe("live");
  });

  it("counts reactions, never says who, and stops serving a removed post", async () => {
    const louise = await person("Louise");
    const maria = await person("Maria");
    const david = await person("David");
    const entryId = await sunset(louise);
    const result = await post(louise, entryId);
    if (result.status !== "posted") throw new Error(result.status);
    const postId = result.postId;

    expect(await setExploreReaction(db, maria, postId, "love", true)).toMatchObject({ mine: ["love"] });
    await setExploreReaction(db, maria, postId, "wow", true);
    await setExploreReaction(db, david, postId, "love", true);
    // Tapping again takes it back.
    await setExploreReaction(db, david, postId, "love", false);
    await setExploreReaction(db, david, postId, "love", true);
    // Not on your own sunset.
    expect(await setExploreReaction(db, louise, postId, "love", true)).toBeNull();

    const seenByMaria = await getExplorePost(db, maria, postId);
    expect(seenByMaria).toMatchObject({ own: false, mine: ["love", "wow"], reactionCount: 3, counts: { great: 0, love: 2, wow: 1, hugs: 0, wish: 0 } });
    const own = await getExplorePost(db, louise, postId);
    expect(own).toMatchObject({ own: true, counts: { love: 2, wow: 1 } });
    expect(JSON.stringify(own)).not.toContain(maria);
    expect((await getOwnPost(db, louise, entryId))?.counts).toEqual({ great: 0, love: 2, wow: 1, hugs: 0, wish: 0 });

    expect(await explorePhoto(db, maria, postId)).toEqual({ ownerId: louise, entryId });
    expect(await removeFromExplore(db, louise, entryId)).toBe(true);
    expect(await explorePhoto(db, maria, postId)).toBeNull();
    expect(await getExplorePost(db, maria, postId)).toBeNull();
    expect(await setExploreReaction(db, maria, postId, "great", true)).toBeNull();
  });

  it("gives the list each sunset's counts, the viewer's own reactions, and which are theirs (#99, M7)", async () => {
    const louise = await person("Louise");
    const maria = await person("Maria");
    const david = await person("David");
    const entryId = await sunset(louise);
    const result = await post(louise, entryId);
    if (result.status !== "posted") throw new Error(result.status);
    await setExploreReaction(db, maria, result.postId, "love", true);
    await setExploreReaction(db, maria, result.postId, "great", true);
    await setExploreReaction(db, david, result.postId, "love", true);
    const inList = async (viewer: string) => (await listExplore(db, viewer, 500)).items.find((i) => i.id === result.postId)!;
    expect(await inList(maria)).toMatchObject({ own: false, mine: ["great", "love"], counts: { great: 1, love: 2, wow: 0 }, reactionCount: 3 });
    expect(await inList(david)).toMatchObject({ own: false, mine: ["love"] });
    expect(await inList(louise)).toMatchObject({ own: true, mine: [], counts: { great: 1, love: 2, wow: 0 } });
  });

  it("takes only Great shot!, Love this! and Wow! on Explore (#99)", async () => {
    const louise = await person("Louise");
    const maria = await person("Maria");
    const entryId = await sunset(louise);
    const result = await post(louise, entryId);
    if (result.status !== "posted") throw new Error(result.status);
    expect(await setExploreReaction(db, maria, result.postId, "great", true)).toMatchObject({ mine: ["great"], counts: { great: 1 } });
    // A browser can still send the old ones; they aren't saved.
    expect(await setExploreReaction(db, maria, result.postId, "hugs" as never, true)).toBeNull();
    expect(await setExploreReaction(db, maria, result.postId, "wish" as never, true)).toBeNull();
    expect((await getOwnPost(db, louise, entryId))?.counts).toEqual({ great: 1, love: 0, wow: 0, hugs: 0, wish: 0 });
  });

  it("migration 0027 takes Sending hugs and Wish I was there off Explore, and keeps the rest", async () => {
    const louise = await person("Louise");
    const maria = await person("Maria");
    const entryId = await sunset(louise);
    const result = await post(louise, entryId);
    if (result.status !== "posted") throw new Error(result.status);
    // As saved before #99, when Explore had the Share Page's four.
    for (const kind of ["great", "love", "wow", "hugs", "wish"]) await db.insert(schema.exploreReactions).values({ postId: result.postId, userId: maria, kind });
    await pool.query(readFileSync(new URL("../../../../db/migrations/0027_explore_three_reactions.sql", import.meta.url), "utf8"));
    expect((await getOwnPost(db, louise, entryId))?.counts).toEqual({ great: 1, love: 1, wow: 1, hugs: 0, wish: 0 });
  });

  it("hides posts by a disabled account", async () => {
    const louise = await person("Louise");
    const maria = await person("Maria");
    const result = await post(louise, await sunset(louise));
    if (result.status !== "posted") throw new Error(result.status);
    await db.update(schema.users).set({ disabledAt: new Date() }).where(eq(schema.users.id, louise));
    expect(await getExplorePost(db, maria, result.postId)).toBeNull();
  });

  it("tells the owner how many people on Explore reacted, in the Journal only, until they open the sunset", async () => {
    const louise = await person("Louise");
    const maria = await person("Maria");
    const david = await person("David");
    const entryId = await sunset(louise);
    const result = await post(louise, entryId);
    if (result.status !== "posted") throw new Error(result.status);
    await setExploreReaction(db, maria, result.postId, "love", true);
    await setExploreReaction(db, maria, result.postId, "wow", true);
    await setExploreReaction(db, david, result.postId, "great", true);

    const [notice] = await listResponseNotices(db, louise);
    expect(notice).toMatchObject({ target: { kind: "explore", entryId, postId: result.postId }, cardOpen: true });
    expect(notice.responders).toHaveLength(2);
    expect(notice.responders.every((r) => r.name === null)).toBe(true);
    expect(responseTags([notice]).has(entryId)).toBe(true);
    // Never in the email.
    expect(await listResponseNotices(db, louise, {}, { explore: false })).toEqual([]);

    await closeExploreReactionCard(db, louise, result.postId);
    expect((await listResponseNotices(db, louise))[0].cardOpen).toBe(false);
    await markExploreReactionsSeen(db, louise, entryId);
    expect(await listResponseNotices(db, louise)).toEqual([]);
  });

  const live = async (userId: string) => {
    const entryId = await sunset(userId);
    const result = await post(userId, entryId);
    if (result.status !== "posted") throw new Error(result.status);
    return { entryId, postId: result.postId };
  };
  const seesIt = async (viewerId: string, postId: string) =>
    (await getExplorePost(db, viewerId, postId)) !== null &&
    (await explorePhoto(db, viewerId, postId)) !== null &&
    (await listExplore(db, viewerId, 500)).items.some((i) => i.id === postId);

  it("hides a reported sunset from the person who reported it at once, and lists it for Louise and Steve", async () => {
    const maria = await person("Maria");
    const david = await person("David");
    const ana = await person("Ana");
    const { entryId, postId } = await live(maria);
    expect(await reportPost(db, maria, postId, "unkind")).toBe(false); // not your own
    expect(await reportPost(db, david, postId, "not_theirs")).toBe(true);
    expect(await reportPost(db, david, postId, "other")).toBe(false); // can't see it anymore
    expect(await seesIt(david, postId)).toBe(false);
    expect(await seesIt(ana, postId)).toBe(true);

    const item = (await listForReview(db)).find((i) => i.postId === postId);
    expect(item).toMatchObject({ entryId, ownerId: maria, status: "live", reports: [{ reason: "not_theirs" }] });
    // The You screen's Admin row counts what's listed.
    const waiting = await reviewCount(db);
    expect(waiting).toBe((await listForReview(db)).length);

    // Keep: the report closes and it stays up, still hidden from David.
    expect(await keepPost(db, postId)).toEqual({ ownerId: maria, entryId });
    expect((await listForReview(db)).some((i) => i.postId === postId)).toBe(false);
    expect(await reviewCount(db)).toBe(waiting - 1);
    expect(await seesIt(ana, postId)).toBe(true);
    expect(await seesIt(david, postId)).toBe(false);
  });

  it("hides a post for good when Louise and Steve hide it", async () => {
    const maria = await person("Maria");
    const ana = await person("Ana");
    const { entryId, postId } = await live(maria);
    await reportPost(db, ana, postId, "child");
    expect(await hidePost(db, postId)).toEqual({ ownerId: maria, entryId });
    expect((await listForReview(db)).some((i) => i.postId === postId)).toBe(false);
    expect((await getOwnPost(db, maria, entryId))?.status).toBe("hidden");
    expect((await listExplore(db, maria, 500)).items.some((i) => i.id === postId)).toBe(false);
  });

  it("lists a held photo once the owner asks to look again, and Put on Explore clears a child hold", async () => {
    const louise = await person("Louise");
    const viewer = await person("Maria");
    const entryId = await sunset(louise, { hasPeople: true });
    await post(louise, entryId, {}, async () => "child");
    const held = await getOwnPost(db, louise, entryId);
    expect((await listForReview(db)).some((i) => i.postId === held!.id)).toBe(false);
    await askToLookAgain(db, louise, entryId);
    expect((await listForReview(db)).find((i) => i.postId === held!.id)).toMatchObject({ status: "held", holdReason: "child", reports: [] });

    await keepPost(db, held!.id);
    expect(await seesIt(viewer, held!.id)).toBe(true);
    const [row] = await db.select({ childCheck: schema.entries.childCheck }).from(schema.entries).where(eq(schema.entries.id, entryId));
    expect(row.childCheck).toBe("cleared");
    // Removed and posted again later, it isn't held for a child again.
    await removeFromExplore(db, louise, entryId);
    expect(await post(louise, entryId, { noChildren: true }, async () => "child")).toMatchObject({ status: "posted" });
  });

  it("blocks both ways, without telling the other person, and works right after a report", async () => {
    const maria = await person("Maria");
    const david = await person("David");
    const ana = await person("Ana");
    const marias = await live(maria);
    const davids = await live(david);
    expect(await blockPoster(db, david, davids.postId)).toBe(false); // not yourself
    expect(await blockPoster(db, david, marias.postId)).toBe(true);
    expect(await seesIt(david, marias.postId)).toBe(false);
    expect(await seesIt(maria, davids.postId)).toBe(false);
    expect(await seesIt(ana, marias.postId)).toBe(true);
    expect(await setExploreReaction(db, maria, davids.postId, "love", true)).toBeNull();

    // "Block Maria too" after reporting: the post is already hidden from him.
    const anas = await live(ana);
    await reportPost(db, david, anas.postId, "unkind");
    expect(await blockPoster(db, david, anas.postId)).toBe(true);
    expect(await seesIt(ana, davids.postId)).toBe(false);
  });

  it("goes when the sunset is deleted", async () => {
    const louise = await person("Louise");
    const entryId = await sunset(louise);
    await post(louise, entryId);
    expect(await deleteEntry(db, louise, entryId)).toBe(true);
    expect(await getOwnPost(db, louise, entryId)).toBeNull();
  });
});
