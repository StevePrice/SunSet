import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { anonymous, isBot, REF_COOKIE, track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { setClaimCookie } from "@/lib/claim-cookie";
import { withDrizzle } from "@/lib/db";
import { parseVisitorId, VISITOR_COOKIE } from "@/lib/reaction-input";
import { getRecipient, parseRecipientToken } from "@/lib/shares";

// "Start your own sunset Journal" on a share page: counts the tap (PRD 3, the growth signal), remembers
// for a day that sign-up came from a share page, then goes to sign-up. From a personal link it also
// remembers the link (Phase 4g, Claim your sunsets), so its sunsets are waiting after sign-up; someone
// already signed in ("Add them to your Journal") goes straight to the check screen.
export async function GET(request: Request, ctx: RouteContext<"/s/[id]/join">) {
  const { id } = await ctx.params;
  const token = parseRecipientToken(new URL(request.url).searchParams.get("r"));
  const recipient = token && (await withDrizzle((db) => getRecipient(db, id, token)));
  if (recipient && token) setClaimCookie(await cookies(), request, { kind: "share", shareId: id, token });
  if (!isBot((await headers()).get("user-agent"))) {
    const cookieStore = await cookies();
    const visitorId = parseVisitorId(cookieStore.get(VISITOR_COOKIE)?.value);
    // From a personal link: the person is in the photo (PRD 3: their sign-up rate vs. other friends).
    const personal = token !== null;
    const { distinctId, properties } = anonymous({ share_id: id, personal });
    await track("share_signup_tapped", visitorId ?? distinctId, properties);
    cookieStore.set(REF_COOKIE, "share", {
      httpOnly: true,
      secure: new URL(request.url).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60,
    });
  }
  if (recipient && (await getCurrentUser().catch(() => null))) redirect("/claim");
  redirect("/sign-in?mode=sign-up");
}
