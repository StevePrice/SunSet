import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { KEEP_COOKIE } from "@/lib/keep-cookie";
import { parseVisitorId, VISITOR_COOKIE } from "@/lib/reaction-input";
import { canKeepSentBack } from "@/lib/sent-backs";
import { keepCookieValue } from "@/lib/signed-links";

// Save it to my Journal, on the Sent screen (Phase 4g, Build Spec 1.4 and 2.3): remembers for a day
// which sunset to keep, then sign-up (or, already signed in, straight to keeping it). Only the
// friend who sent it, on the same device, can keep it. A plain link, so it isn't prefetched.
export async function GET(request: Request, ctx: RouteContext<"/s/[id]/send/keep">) {
  const { id: shareId } = await ctx.params;
  const sentBackId = new URL(request.url).searchParams.get("b") ?? "";
  const cookieStore = await cookies();
  const visitorId = parseVisitorId(cookieStore.get(VISITOR_COOKIE)?.value);
  const allowed = /^[0-9A-Za-z]{22}$/.test(sentBackId) && (await withDrizzle((db) => canKeepSentBack(db, sentBackId, visitorId)));
  if (!allowed) redirect(`/s/${shareId}`);
  const { env } = await getCloudflareContext({ async: true });
  cookieStore.set(KEEP_COOKIE, await keepCookieValue(env.BETTER_AUTH_SECRET, sentBackId), {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
  if (await getCurrentUser().catch(() => null)) redirect("/keep");
  redirect("/sign-in?mode=sign-up");
}
