// The email when someone responds (MVP PRD 6.9b, decided December 26, 2026; designs K7 and K8).
// - Nobody gets it without saying yes: the question comes once, after their first share, and the
//   choice is on the You screen. It's separate from the two friend emails (Phase 4g), which start on.
// - One email a day at most, however many friends respond, about family and friends only (Explore
//   reactions will never send one). Responses already seen in the app aren't emailed.
// - The hourly job (worker.ts → /api/jobs/response-emails) waits a few minutes after a response,
//   so a friend who reacts and then writes back is told about in one email.
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { users } from "@/db/schema";
import type { Db } from "@/lib/db";
import { responseEmail, type EmailMessage } from "@/lib/email";
import { alsoLine, noticeHeadline, seeWhatSent } from "@/lib/response-notice-text";
import { listResponseNotices, noticePath, type ResponseNotice } from "@/lib/responses";
import { emailsOffUrl } from "@/lib/signed-links";

export const DAY_MS = 24 * 60 * 60 * 1000;
/** How long a response waits before it's emailed, so what a friend sends together goes together. */
export const SETTLE_MS = 10 * 60 * 1000;

export type ResponseEmailSettings = { on: boolean; asked: boolean };

export async function getResponseEmailSettings(db: Db, userId: string): Promise<ResponseEmailSettings | null> {
  const [row] = await db
    .select({ on: users.responseEmails, askedAt: users.responseEmailAskedAt })
    .from(users)
    .where(eq(users.id, userId));
  return row ? { on: row.on, asked: row.askedAt !== null } : null;
}

/**
 * Yes or no, from the question after the first share (K7) or the You screen. Saying yes covers
 * responses from then on, not ones that came in before.
 */
export async function setResponseEmails(db: Db, userId: string, on: boolean, now = new Date()): Promise<void> {
  await db
    .update(users)
    .set({
      responseEmails: on,
      responseEmailAskedAt: sql`coalesce(${users.responseEmailAskedAt}, ${now})`,
      ...(on && { responseEmailsThrough: now }),
    })
    .where(eq(users.id, userId));
}

/** The email for these notices (newest first), about the newest one. */
export async function buildResponseEmail(
  to: { id: string; email: string },
  notices: ResponseNotice[],
  origin: string,
  secret: string,
): Promise<EmailMessage> {
  const [newest] = notices;
  return responseEmail(to.email, {
    headline: noticeHeadline(newest.responders, newest.thing),
    title: newest.title,
    imageUrl: newest.photoPath && `${origin}${newest.photoPath}`,
    also: alsoLine(newest.responders),
    others: notices.length - 1,
    action: seeWhatSent(newest.responders),
    url: `${origin}${noticePath(newest)}`,
    offUrl: await emailsOffUrl(origin, secret, to.id),
  });
}

export type JobResult = { sent: number; failed: number };

/** Sends each email that's due. Run hourly; safe to run more often. */
export async function sendResponseEmails(
  db: Db,
  options: {
    now?: Date;
    origin: string;
    secret: string;
    send: (message: EmailMessage) => Promise<void>;
    /** After each email goes: how many sunsets it covered. */
    onSent?: (userId: string, sunsets: number) => Promise<void>;
  },
): Promise<JobResult> {
  const now = options.now ?? new Date();
  const until = new Date(now.getTime() - SETTLE_MS);
  const due = await db
    .select({ id: users.id, email: users.email, through: users.responseEmailsThrough })
    .from(users)
    .where(
      and(
        eq(users.responseEmails, true),
        isNull(users.disabledAt),
        or(isNull(users.responseEmailSentAt), lte(users.responseEmailSentAt, new Date(now.getTime() - DAY_MS))),
      ),
    );

  const result: JobResult = { sent: 0, failed: 0 };
  for (const user of due) {
    try {
      const notices = await listResponseNotices(db, user.id, { after: user.through, until }, { explore: false });
      if (!notices.length) continue;
      await options.send(await buildResponseEmail(user, notices, options.origin, options.secret));
      await db.update(users).set({ responseEmailSentAt: now, responseEmailsThrough: until }).where(eq(users.id, user.id));
      result.sent++;
      await options.onSent?.(user.id, notices.length);
    } catch (error) {
      // One bad address shouldn't stop everyone else's email; it's tried again next hour.
      console.error(`Couldn't send the response email to ${user.id}:`, error);
      result.failed++;
    }
  }
  return result;
}
