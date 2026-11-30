// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { createEntry, getEntry, setSkyMoment } from "./entries";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("the Sunrise or Sunset label on entries (PRD 6.11)", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const user = `sky-${crypto.randomUUID()}`;
  const base = { story: null, takenAt: null, location: null, photoWidth: 1, photoHeight: 1 };

  beforeAll(async () => {
    await db.insert(schema.users).values({ id: user, name: "Sky", email: `${user}@example.com` });
  });
  afterAll(async () => {
    await pool.query("delete from users where id = $1", [user]);
    await pool.end();
  });

  it("is Sunset with no source when nothing says otherwise", async () => {
    const entry = await createEntry(db, user, crypto.randomUUID(), base);
    expect(entry).toMatchObject({ skyMoment: "sunset", skyMomentSource: "default" });
  });

  it("keeps the label and its source, and the person's change in Edit wins", async () => {
    const id = crypto.randomUUID();
    const entry = await createEntry(db, user, id, { ...base, skyMoment: "sunrise", skyMomentSource: "time" });
    expect(entry).toMatchObject({ skyMoment: "sunrise", skyMomentSource: "time" });
    expect(await setSkyMoment(db, user, id, "sunset")).toEqual({ changed: true });
    expect(await getEntry(db, user, id)).toMatchObject({ skyMoment: "sunset", skyMomentSource: "person" });
    expect(await setSkyMoment(db, user, id, "sunset")).toEqual({ changed: false });
  });

  it("can't change someone else's entry", async () => {
    const id = crypto.randomUUID();
    await createEntry(db, user, id, base);
    expect(await setSkyMoment(db, "someone-else", id, "sunrise")).toBeNull();
    expect(await getEntry(db, user, id)).toMatchObject({ skyMoment: "sunset" });
  });
});
