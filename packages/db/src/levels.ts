// Works out an entry's stored level from its parts (Rarity Levels PRD 8), in the database, so the
// scorer and the web app apply the same rule: nothing until scored; Once in a Lifetime when the
// owner called it; otherwise the sky level, one up for a moment. Run it after changing any part (a
// separate statement: UPDATE … SET reads the row as it was before the statement).
import { eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { entries } from "./schema";

export const levelExpression = sql<number | null>`CASE
  WHEN ${entries.skyLevel} IS NULL THEN NULL
  WHEN ${entries.levelSource} = 'person' THEN 3
  ELSE LEAST(3, ${entries.skyLevel} + CASE WHEN ${entries.moment} THEN 1 ELSE 0 END)
END`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDb = PgDatabase<PgQueryResultHKT, any>;

export async function refreshLevel(db: AnyDb, entryId: string): Promise<number | null> {
  const [row] = await db
    .update(entries)
    .set({ level: levelExpression })
    .where(eq(entries.id, entryId))
    .returning({ level: entries.level });
  return row?.level ?? null;
}
