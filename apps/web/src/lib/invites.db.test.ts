// Runs against a real PostGIS database when TEST_DATABASE_URL is set (CI sets it).
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { closeInviteCard, inviteCardOpen, markInviteCardShown } from "./invites";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("the one-time invite card (PRD 6.12d)", () => {
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const user = `invites-${crypto.randomUUID()}`;

  beforeAll(async () => {
    await db.insert(schema.users).values({ id: user, name: "Inv", email: `${user}@example.com` });
  });
  afterAll(async () => {
    await pool.query("delete from users where id = $1", [user]);
    await pool.end();
  });

  it("counts the first showing once, and stays until it's dismissed or used", async () => {
    expect(await inviteCardOpen(db, user)).toBe(true);
    expect(await markInviteCardShown(db, user)).toBe(true);
    expect(await markInviteCardShown(db, user)).toBe(false);
    expect(await inviteCardOpen(db, user)).toBe(true);
    expect(await closeInviteCard(db, user)).toBe(true);
    expect(await closeInviteCard(db, user)).toBe(false);
    expect(await inviteCardOpen(db, user)).toBe(false);
  });

  it("is never open for a user that doesn't exist", async () => {
    expect(await inviteCardOpen(db, "no-such-user")).toBe(false);
  });
});
