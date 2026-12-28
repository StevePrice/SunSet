import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { sentBackClip, sentBackPhotoKey, sentBackOwner } from "@/lib/sent-backs";
import { checkSentBackPhotoSignature } from "@/lib/signed-links";
import { serveClip } from "@/lib/story/serve-clip";

const notFound = () => new Response("Not found", { status: 404 });

// A sunset a friend sent back (Phase 4g, 2.9 and 2.10): its photo (display, thumb) and recording
// (voice), for the owner only. "email" is the photo for "Steve sent you a sunset", with the
// signature from the email instead of a session. Delete removes the files for good, so the cache
// is private and short.
export async function GET(request: Request, ctx: RouteContext<"/api/sent-backs/[id]/[variant]">) {
  const { id, variant } = await ctx.params;
  const { env } = await getCloudflareContext({ async: true });
  let ownerId: string | null = null;
  if (variant === "email") {
    const signature = new URL(request.url).searchParams.get("s") ?? "";
    if (!env.BETTER_AUTH_SECRET || !(await checkSentBackPhotoSignature(env.BETTER_AUTH_SECRET, id, signature))) return notFound();
    ownerId = await withDrizzle((db) => sentBackOwner(db, id));
  } else if (variant === "display" || variant === "thumb" || variant === "voice") {
    ownerId = (await getCurrentUser())?.id ?? null;
  }
  if (!ownerId) return notFound();
  const owner = ownerId;

  if (variant === "voice") {
    const clip = await withDrizzle((db) => sentBackClip(db, owner, id));
    return clip ? serveClip(request, clip, "private, max-age=300") : notFound();
  }
  const key = await withDrizzle((db) => sentBackPhotoKey(db, owner, id, variant === "thumb" ? "thumb" : "display"));
  const object = key ? await env.PHOTOS.get(key) : null;
  if (!object) return notFound();
  return new Response(object.body, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": variant === "email" ? "public, max-age=86400" : "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      ETag: object.httpEtag,
    },
  });
}
