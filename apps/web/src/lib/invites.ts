// The one-time "Know someone who'd love this?" card on From your friends (PRD 6.12d). The message and
// link are in invite-message.ts, which the browser also uses.
import { and, eq, isNull } from "drizzle-orm";
import { users } from "@/db/schema";
import type { Db } from "@/lib/db";

/** Whether the one-time card is still to be shown (it hasn't been dismissed or used). */
export async function inviteCardOpen(db: Db, userId: string): Promise<boolean> {
  const [row] = await db.select({ closedAt: users.inviteCardClosedAt }).from(users).where(eq(users.id, userId));
  return row !== undefined && row.closedAt === null;
}

/** Records the first time the card is shown. True only that first time, so it's counted once. */
export async function markInviteCardShown(db: Db, userId: string): Promise<boolean> {
  const rows = await db
    .update(users)
    .set({ inviteCardShownAt: new Date() })
    .where(and(eq(users.id, userId), isNull(users.inviteCardShownAt)))
    .returning({ id: users.id });
  return rows.length > 0;
}

/** Dismissed (×) or used (Invite a friend): the card never comes back. True the first time. */
export async function closeInviteCard(db: Db, userId: string): Promise<boolean> {
  const rows = await db
    .update(users)
    .set({ inviteCardClosedAt: new Date() })
    .where(and(eq(users.id, userId), isNull(users.inviteCardClosedAt)))
    .returning({ id: users.id });
  return rows.length > 0;
}
