import { getCloudflareContext } from "@opennextjs/cloudflare";
import { connection } from "next/server";
import { track } from "@/lib/analytics";
import { withDrizzle } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { sendResponseEmails } from "@/lib/response-emails";
import { checkJobToken, RESPONSE_EMAILS_JOB } from "@/lib/signed-links";

// The hourly response emails (PRD 6.9b), started by the Worker's cron trigger (worker.ts). Only the
// Worker has the token. Running it again does no harm: each person gets one email a day at most.
export async function POST(request: Request) {
  await connection();
  const { env } = await getCloudflareContext({ async: true });
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!env.BETTER_AUTH_SECRET || !(await checkJobToken(env.BETTER_AUTH_SECRET, RESPONSE_EMAILS_JOB, token))) {
    return new Response("Not found", { status: 404 });
  }
  const result = await withDrizzle((db) =>
    sendResponseEmails(db, {
      origin: env.BETTER_AUTH_URL,
      secret: env.BETTER_AUTH_SECRET,
      send: (message) => sendEmail(env, message),
      onSent: (userId, sunsets) => track("response_email_sent", userId, { sunsets }),
    }),
  );
  console.log(`Response emails: ${result.sent} sent, ${result.failed} failed`);
  return Response.json(result);
}
