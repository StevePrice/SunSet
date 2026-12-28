import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { setClaimCookie } from "@/lib/claim-cookie";
import { CLAIM_COOKIE, findClaimable, parseClaimCookie } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";

// Claim your sunsets (Phase 4g, Build Spec 1.1): where a signed-in person with a claim cookie is
// sent, from the Journal after sign-in or from "Add them to your Journal" on a link. Once there are
// sunsets to offer it opens the check screen (after Welcome for a new account), and marks the
// cookie as offered so the Journal doesn't send them again. With nothing left to claim (the links
// were stopped or already claimed), the cookie goes and the Journal opens as usual.
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const cookieStore = await cookies();
  const claim = parseClaimCookie(cookieStore.get(CLAIM_COOKIE)?.value);
  const found = claim && (await withDrizzle((db) => findClaimable(db, claim.ref, user.id)));
  if (!claim || !found?.items.length) {
    cookieStore.delete(CLAIM_COOKIE);
    redirect("/journal");
  }
  if (!user.name.trim()) redirect("/welcome");
  setClaimCookie(cookieStore, request, claim.ref, true);
  redirect("/welcome/sunsets");
}
