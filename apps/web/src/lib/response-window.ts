// Shared by responses.ts and share-sets.ts (which reads the set tables for it): which responses
// count as new, as SQL conditions.
import { gt, lte, sql, type AnyColumn, type SQL } from "drizzle-orm";

/** Limits on which responses count: after `after` (what an email already covered), up to `until`. */
export type ResponseWindow = { after?: Date | null; until?: Date };

/** Came in after the owner last opened it; null means never opened, so everything counts. */
export function afterSeen(at: AnyColumn, seenAt: AnyColumn): SQL {
  return sql`${at} > coalesce(${seenAt}, '-infinity'::timestamptz)`;
}

/** The window's limits on top of "not seen yet". */
export function windowed(at: AnyColumn, window: ResponseWindow): SQL[] {
  return [...(window.after ? [gt(at, window.after)] : []), ...(window.until ? [lte(at, window.until)] : [])];
}
