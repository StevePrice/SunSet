import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { CLAIM_COOKIE, findClaimable, parseClaimCookie } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";
import { CheckSunsets } from "./check-sunsets";

export const metadata = { title: "Your sunsets · Sunset Soul" };

// Check your sunsets (Phase 4g, Build Spec 2.4b): the sunsets a personal or set link brings, all
// checked, so the person can uncheck any that aren't theirs before anything is copied. Also the
// confirm for someone who already has an account ("Add Louise's 8 sunsets to your Journal?").
export default async function CheckSunsetsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.name.trim()) redirect("/welcome");
  const claim = parseClaimCookie((await cookies()).get(CLAIM_COOKIE)?.value);
  const found = claim && (await withDrizzle((db) => findClaimable(db, claim.ref, user.id)));
  // Nothing left to claim: /claim clears the cookie and opens the Journal.
  if (!found?.items.length) redirect("/claim");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-10 pb-8">
      <CheckSunsets
        ownerName={found.ownerName || "A friend"}
        sunsets={found.items.map((item) => ({
          id: item.entryId,
          alt: item.title ?? item.story ?? `A ${item.skyMoment === "sunrise" ? "sunrise" : "sunset"}`,
        }))}
      />
    </main>
  );
}
