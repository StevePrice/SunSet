import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";
import { latestClaim } from "@/lib/claims";
import { withDrizzle } from "@/lib/db";

export const metadata = { title: "Your Journal · Sunset Soul" };

/** Arrival follows the claim straight away; coming back later just opens the Journal. */
const SHOWN_FOR_MS = 30 * 60 * 1000;

// Arrival (Phase 4g, Build Spec 2.5): right after the sunsets a link brought are copied in.
export default async function ArrivedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const claim = await withDrizzle((db) => latestClaim(db, user.id, SHOWN_FOR_MS));
  if (!claim) redirect("/journal");
  const owner = claim.ownerName ?? "a friend";
  const count = claim.ids.length;
  // A 2×2 grid: up to four photos, or three and "+N more".
  const shown = count > 4 ? claim.ids.slice(0, 3) : claim.ids;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-4 pt-10 pb-8">
      <Logo width={135} />
      <h1 className="font-serif text-display">
        {count === 1 ? `Your sunset with ${owner} is in your Journal` : `${count} sunsets with ${owner} are in your Journal`}
      </h1>
      <ul className={`grid gap-2 ${count === 1 ? "grid-cols-1" : "grid-cols-2"}`} aria-hidden>
        {shown.map((id) => (
          <li key={id}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the person's own photo, served as is */}
            <img src={`/api/photos/${id}/thumb`} alt="" className="aspect-square w-full rounded-ss-md object-cover" />
          </li>
        ))}
        {count > 4 && (
          <li className="flex aspect-square items-center justify-center rounded-ss-md bg-surface-raised font-serif text-title-2">
            +{count - 3} more
          </li>
        )}
      </ul>
      <p className="ss-story text-ink-story">
        {count === 1 ? "It has" : "Each one has"} {owner}&apos;s story{claim.added ? ", and what you added to the story" : ""}.{" "}
        {count === 1 ? "It's yours to keep." : "They're yours to keep."}
      </p>
      <ButtonLink href="/journal" variant="action" className="mt-auto w-full">
        See your Journal
      </ButtonLink>
    </main>
  );
}
