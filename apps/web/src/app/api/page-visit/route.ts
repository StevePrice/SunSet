import { headers } from "next/headers";
import { anonymous, isBot, track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { referrerHost } from "@/lib/home-tracking";
import { homeDistinctId } from "@/lib/home-visitor";

// POST /api/page-visit (Build Spec SEO and AEO, sections 6.1 and 8), from components/page-visit.tsx
// on the FAQ: page_viewed, anonymous, with the referring site's host only, so Louise can see visits
// from search engines and AI tools; and faq_link_tapped when one of the app's FAQ links brought them.

const PAGES = new Set(["/faq"]);
const FAQ_LINKS = new Set(["home_closing", "sign_in", "you_screen"]);

export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  const requestHeaders = await headers();
  if (isBot(requestHeaders.get("user-agent"))) return done;
  const body = (await request.json().catch(() => null)) as { path?: unknown; query?: unknown; referrer?: unknown } | null;
  const path = typeof body?.path === "string" ? body.path : "";
  if (!PAGES.has(path)) return done;
  const query = typeof body?.query === "string" ? body.query.slice(0, 1000) : "";
  const referrer = typeof body?.referrer === "string" ? body.referrer.slice(0, 2000) : "";

  const { distinctId, properties } = anonymous({ path, referrer_host: referrerHost(referrer, requestHeaders.get("host")) });
  await track("page_viewed", distinctId, properties);

  const from = new URLSearchParams(query).get("from");
  if (from && FAQ_LINKS.has(from)) {
    const user = await getCurrentUser().catch(() => null);
    await track("faq_link_tapped", user?.id ?? (await homeDistinctId()), { where: from });
  }
  return done;
}
