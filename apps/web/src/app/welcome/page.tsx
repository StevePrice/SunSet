import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";
import { CLAIM_COOKIE, findClaimable, parseClaimCookie } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";
import { WelcomeForm } from "./welcome-form";

export const metadata = { title: "Welcome · Sunset Soul" };

// Welcome / first name (Phase 4e, Build Spec 3.1): shown once, after the first sign-in, when the
// account has no first name (the Journal sends people here). No header button and no bottom bar.
// From a personal or set link (Phase 4g, Build Spec 2.4): the name is filled in from the link, and a
// card says the sunsets it brings are coming too.
export default async function WelcomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.name.trim()) redirect("/journal");
  const claim = parseClaimCookie((await cookies()).get(CLAIM_COOKIE)?.value);
  const found = claim && (await withDrizzle((db) => findClaimable(db, claim.ref, user.id)));
  const items = found?.items ?? [];
  const owner = found?.ownerName || "a friend";

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-4 pt-10 pb-8">
      <Logo width={135} />
      <div className="flex flex-col gap-3">
        <h1 className="font-serif text-display">Welcome to Sunset Soul</h1>
        <p className="ss-story text-ink-story">Your sunsets, your stories, shared with family and friends.</p>
      </div>
      {found && items.length > 0 && (
        <div className="flex items-center gap-3 rounded-ss-lg bg-surface-raised p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small private photo, served as is */}
          <img src={`/claim/photo/${items[0].entryId}`} alt="" className="size-14 shrink-0 rounded-ss-md object-cover" />
          <p className="font-bold">
            {items.length === 1 ? `A sunset from ${owner} is coming with you.` : `${items.length} sunsets from ${owner} are coming with you.`}
          </p>
        </div>
      )}
      <hr className="border-divider" />
      <WelcomeForm
        suggestedName={found && items.length > 0 ? found.personName : null}
        ownerName={found?.ownerName || null}
        claim={items.length === 1 ? { single: items[0].entryId } : items.length > 1 ? { many: true } : null}
      />
    </main>
  );
}
