import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { anonymous, isBot, REF_COOKIE, track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { setClaimCookie } from "@/lib/claim-cookie";
import { parseClaimRef } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";
import { parseVisitorId, VISITOR_COOKIE } from "@/lib/reaction-input";
import { getPublicSet } from "@/lib/share-sets";

// "Start your own sunset Journal" on a set page (4f-5): counted like the single Share Page's, then
// sign-up. It also remembers the set (Phase 4g, Claim your sunsets), so its sunsets are waiting after
// sign-up; someone already signed in goes straight to the check screen.
export async function GET(request: Request, ctx: RouteContext<"/s/set/[id]/join">) {
  const { id } = await ctx.params;
  const ref = parseClaimRef(`set.${id}`);
  const live = ref && (await withDrizzle((db) => getPublicSet(db, id)));
  if (ref && live) setClaimCookie(await cookies(), request, ref);
  if (!isBot((await headers()).get("user-agent"))) {
    const cookieStore = await cookies();
    const visitorId = parseVisitorId(cookieStore.get(VISITOR_COOKIE)?.value);
    // A set is always for the person named in its sunsets.
    const { distinctId, properties } = anonymous({ set_id: id, personal: true, set: true });
    await track("share_signup_tapped", visitorId ?? distinctId, properties);
    cookieStore.set(REF_COOKIE, "share", {
      httpOnly: true,
      secure: new URL(request.url).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60,
    });
  }
  if (ref && live && (await getCurrentUser().catch(() => null))) redirect("/claim");
  redirect("/sign-in?mode=sign-up");
}
