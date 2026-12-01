import { cookies, headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { isBot, track } from "@/lib/analytics";
import {
  HOME_VISITOR_COOKIE,
  HOME_VISITOR_COOKIE_MAX_AGE,
  homeDistinctIdFor,
  newVisitorId,
  parseHomeVisitorId,
  referrerHost,
  serializeUtm,
  UTM_COOKIE,
  UTM_COOKIE_MAX_AGE,
  utmFromSearchParams,
  utmProperties,
} from "@/lib/home-tracking";

/**
 * POST /api/home-visit: home_viewed (Homepage Build Spec 5), sent by the homepage once it has
 * loaded (components/home-visit.tsx). Pages can't set cookies while rendering, so this also gives a first-time visitor
 * the random visitor id (unique visitors, and linking the visit to the account if they sign up) and
 * keeps a campaign link's UTM values for a day. Only the referring site's host is sent.
 */
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  const requestHeaders = await headers();
  if (await getCurrentUser().catch(() => null)) return done;
  const body = (await request.json().catch(() => null)) as { query?: unknown; referrer?: unknown } | null;
  const query = typeof body?.query === "string" ? body.query : "";
  const referrer = typeof body?.referrer === "string" ? body.referrer : "";

  const cookieStore = await cookies();
  const secure = new URL(request.url).protocol === "https:";
  const options = { httpOnly: true, secure, sameSite: "lax" as const, path: "/" };

  let visitorId = parseHomeVisitorId(cookieStore.get(HOME_VISITOR_COOKIE)?.value);
  if (!visitorId) {
    visitorId = newVisitorId();
    cookieStore.set(HOME_VISITOR_COOKIE, visitorId, { ...options, maxAge: HOME_VISITOR_COOKIE_MAX_AGE });
  }
  const utm = utmFromSearchParams(new URLSearchParams(query.slice(0, 1000)));
  if (utm) cookieStore.set(UTM_COOKIE, serializeUtm(utm), { ...options, maxAge: UTM_COOKIE_MAX_AGE });

  // Link-preview fetchers don't run the page's script, but just in case. (Cookies do no harm.)
  if (isBot(requestHeaders.get("user-agent"))) return done;
  await track("home_viewed", homeDistinctIdFor(visitorId), {
    ...utmProperties(utm),
    referrer_host: referrerHost(referrer.slice(0, 2000), requestHeaders.get("host")),
  });
  return done;
}
