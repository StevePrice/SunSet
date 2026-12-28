import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { CLAIM_COOKIE, findClaimable, parseClaimCookie, parseClaimRef } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";
import { photoKey } from "@/lib/entries";

const notFound = () => new Response("Not found", { status: 404 });

// The small photos of the sunsets a personal or set link brings (Phase 4g): in the Share Page
// footer ("Steve, you're in 8 of Louise's sunsets", with the link in `c`), and on Welcome and the
// check screen (from the claim cookie). Only a sunset that link brings, and only while it's unclaimed.
export async function GET(request: Request, ctx: RouteContext<"/claim/photo/[entryId]">) {
  const { entryId } = await ctx.params;
  const ref = parseClaimRef(new URL(request.url).searchParams.get("c")) ?? parseClaimCookie((await cookies()).get(CLAIM_COOKIE)?.value)?.ref;
  if (!ref) return notFound();
  const viewer = await getCurrentUser().catch(() => null);
  const found = await withDrizzle((db) => findClaimable(db, ref, viewer?.id ?? null));
  if (!found?.items.some((item) => item.entryId === entryId)) return notFound();

  const { env } = await getCloudflareContext({ async: true });
  const object = await env.PHOTOS.get(photoKey(found.ownerId, entryId, "thumb"));
  if (!object) return notFound();
  return new Response(object.body, {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600", ETag: object.httpEtag },
  });
}
