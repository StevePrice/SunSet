import { getCurrentUser } from "@/lib/auth";
import { getCopiedClip } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";
import { serveClip } from "@/lib/story/serve-clip";

const notFound = () => new Response("Not found", { status: 404 });

// A recording that came with a copy (Phase 4g): the sharer telling the story, or what this person
// said when they added to it. Served to the copy's owner only, with Range support.
export async function GET(request: Request, ctx: RouteContext<"/api/copied-clips/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return notFound();
  const clip = await withDrizzle((db) => getCopiedClip(db, user.id, id));
  if (!clip) return notFound();
  return serveClip(request, clip, "private, max-age=3600");
}
