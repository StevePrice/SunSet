// The claim cookie (Phase 4g, Build Spec 1.1): set when "Start your own sunset Journal" is tapped
// on a personal or set link, so the sunsets it brings can be offered after sign-up. httpOnly, 1 day.
import { CLAIM_COOKIE, CLAIM_COOKIE_MAX_AGE, claimCookieValue, type ClaimRef } from "@/lib/claims";

type CookieStore = { set: (name: string, value: string, options: Record<string, unknown>) => unknown };

export function setClaimCookie(store: CookieStore, request: Request, ref: ClaimRef, offered = false): void {
  store.set(CLAIM_COOKIE, claimCookieValue(ref, offered), {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: CLAIM_COOKIE_MAX_AGE,
  });
}
