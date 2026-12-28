import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { photoKey } from "@/lib/entries";
import { explorePhoto } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";

// A photo on Explore (MVP PRD 6.14), for people signed in only, while the post is live. Private
// caching: a removed post's photo stops being served at once.
export async function GET(_request: Request, ctx: RouteContext<"/api/explore/[id]/[variant]">) {
  const { id, variant } = await ctx.params;
  if (variant !== "display" && variant !== "thumb") return new Response("Not found", { status: 404 });
  const user = await getCurrentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const post = await withDrizzle(async (db) => ((await canSeeExplore(db, user.id)) ? explorePhoto(db, user.id, id) : null));
  if (!post) return new Response("Not found", { status: 404 });

  const { env } = await getCloudflareContext({ async: true });
  const object = await env.PHOTOS.get(photoKey(post.ownerId, post.entryId, variant));
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-cache", ETag: object.httpEtag },
  });
}
