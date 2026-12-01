import { cookies } from "next/headers";
import { anonymous } from "@/lib/analytics";
import { HOME_VISITOR_COOKIE, homeDistinctIdFor, parseHomeVisitorId } from "@/lib/home-tracking";

/** The homepage visitor's PostHog id from their cookie, or a one-off id if it's missing. */
export async function homeDistinctId(): Promise<string> {
  const visitorId = parseHomeVisitorId((await cookies()).get(HOME_VISITOR_COOKIE)?.value);
  return visitorId ? homeDistinctIdFor(visitorId) : anonymous().distinctId;
}
