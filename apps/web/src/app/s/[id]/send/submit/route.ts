import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import { anonymous, shareFacts, track } from "@/lib/analytics";
import { withDrizzle } from "@/lib/db";
import { parseTakenAt, parseTimeZoneName } from "@/lib/entry-input";
import { resizeJpeg } from "@/lib/image-codecs";
import { DISPLAY_EDGE, THUMB_EDGE } from "@/lib/photo-size";
import { clientIp, hitRateLimit } from "@/lib/rate-limit";
import { parseVisitorId, recipientTokenSchema, VISITOR_COOKIE, visitorNameSchema } from "@/lib/reaction-input";
import { resolveVisitor } from "@/lib/reactions";
import {
  MAX_SENT_BACK_STORY,
  planSendBack,
  runSafetyCheck,
  saveSentBack,
  SENT_BACK_LIMIT,
  SENT_BACK_REJECTED,
  sentBackKey,
} from "@/lib/sent-backs";
import { checkSentBack } from "@/lib/story/ai";
import { setVisitorCookie } from "@/lib/visitor-cookie";

// Send to Louise (Build Spec 1.4 and 2.2): a friend's sunset, its story, and their recording if
// they made one. The browser has already re-encoded the photo; the server decodes and re-encodes it
// again, so whatever was sent, only the pixels are stored: no metadata, no location. Then the
// safety check (a sunset or a sunrise, and safe), on the owner's daily AI limit. If it fails,
// nothing is stored.
const fail = (error: string, status = 400) => Response.json({ error }, { status });

/** The browser sends a JPEG of at most 2560px; this leaves room for a high-quality one. */
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const IP_LIMIT = 20;
const IP_WINDOW_MS = 24 * 60 * 60 * 1000;
const TRY_AGAIN = "Couldn't send. Try again.";

export async function POST(request: Request, ctx: RouteContext<"/s/[id]/send/submit">) {
  const { id } = await ctx.params;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PHOTO_BYTES + 64 * 1024) return fail("That photo is too big.", 413);
  // A cross-site form could post multipart data; browsers always send Origin on POST, so check it.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return fail("Not allowed.", 403);

  const form = await request.formData().catch(() => null);
  const photo = form?.get("photo");
  if (!(photo instanceof Blob) || photo.size === 0) return fail("Choose a sunset photo first.");
  if (photo.size > MAX_PHOTO_BYTES) return fail("That photo is too big.", 413);
  const rawText = form?.get("text");
  const text = typeof rawText === "string" ? rawText.trim().slice(0, MAX_SENT_BACK_STORY) || null : null;
  const spoken = form?.get("spoken") === "1";
  const name = visitorNameSchema.safeParse(form?.get("name") ?? undefined);
  const recipient = recipientTokenSchema.safeParse(form?.get("recipient") ?? undefined);

  const cookieStore = await cookies();
  const cookieId = parseVisitorId(cookieStore.get(VISITOR_COOKIE)?.value);

  const planned = await withDrizzle(async (db) => {
    if (!(await hitRateLimit(db, `sendback:ip:${clientIp(request.headers)}`, IP_LIMIT, IP_WINDOW_MS))) return { status: "limited" as const };
    const visitor = await resolveVisitor(db, id, {
      cookieId,
      name: name.success ? name.data : undefined,
      recipientToken: recipient.success ? recipient.data : null,
      fresh: form?.get("fresh") === "1",
    });
    if (visitor.status !== "ok") return visitor;
    const plan = await planSendBack(db, id, visitor.visitorId);
    return { ...plan, visitor };
  });

  if ("visitor" in planned && planned.visitor.isNew) setVisitorCookie(cookieStore, request, planned.visitor.visitorId);
  if (planned.status === "limited") return fail("That's a lot of sending. Please try again later.", 429);
  if (planned.status === "need_name") return Response.json({ needName: true }, { status: 400 });
  if (planned.status === "not_found") return fail("This sunset isn't shared any more.", 404);
  const visitorId = planned.visitor.visitorId;
  const facts = () => withDrizzle((db) => shareFacts(db, id));
  if (planned.status === "limit") {
    await track("send_back_limit_hit", visitorId, anonymous(await facts()).properties);
    return Response.json({ error: SENT_BACK_LIMIT, limit: true }, { status: 429 });
  }
  const { plan } = planned;

  // Only the decoded pixels go on: the metadata (EXIF, GPS) is left behind with the upload.
  let display: Awaited<ReturnType<typeof resizeJpeg>>;
  let thumb: Awaited<ReturnType<typeof resizeJpeg>>;
  try {
    display = await resizeJpeg(await photo.arrayBuffer(), DISPLAY_EDGE);
    thumb = await resizeJpeg(display.jpeg, THUMB_EDGE);
  } catch (error) {
    console.error("Sent-back photo couldn't be re-encoded:", error);
    return fail("That photo couldn't be opened. Try another one.");
  }

  const { env } = await getCloudflareContext({ async: true });
  const verdict = await withDrizzle((db) => runSafetyCheck(db, plan.ownerId, () => checkSentBack(env, display.jpeg)));
  if (verdict === "rejected") {
    await track("send_back_rejected", visitorId, anonymous(await facts()).properties);
    return Response.json({ error: SENT_BACK_REJECTED, rejected: true }, { status: 422 });
  }
  // The owner's AI for the day is used up: like the friend's own limit, try again tomorrow.
  if (verdict === "limited") return Response.json({ error: SENT_BACK_LIMIT, limit: true }, { status: 429 });
  if (verdict === "failed") return fail(TRY_AGAIN, 503);

  const photoKey = sentBackKey(plan.ownerId, plan.id, "display.jpg");
  const thumbKey = sentBackKey(plan.ownerId, plan.id, "thumb.jpg");
  const jpeg = { httpMetadata: { contentType: "image/jpeg" } };
  await Promise.all([env.PHOTOS.put(photoKey, display.jpeg, jpeg), env.PHOTOS.put(thumbKey, thumb.jpeg, jpeg)]);
  const removeFiles = () => Promise.all([env.PHOTOS.delete(photoKey), env.PHOTOS.delete(thumbKey)]);
  const saved = await withDrizzle((db) =>
    saveSentBack(db, id, visitorId, plan, {
      photo: { r2Key: photoKey, width: display.width, height: display.height },
      text,
      spoken,
      takenAt: parseTakenAt(form?.get("takenAt")),
      timeZone: parseTimeZoneName(form?.get("timeZone")),
    }),
  ).catch(async (error) => {
    await removeFiles();
    throw error;
  });
  if (saved.status === "not_found") {
    await removeFiles();
    return fail("This sunset isn't shared any more.", 404);
  }
  if (saved.droppedKey) await env.PHOTOS.delete(saved.droppedKey);

  await track("send_back_sent", visitorId, anonymous({ ...(await facts()), spoken: saved.spoken, story: text !== null, personal: recipient.success }).properties);
  return Response.json({ sent: true, id: plan.id }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
