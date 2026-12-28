import { headers } from "next/headers";
import { Logo } from "@/components/logo";
import { anonymous, isBot, track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { addableShare, findClaimable, formatClaimRef, sharedCopy, type ClaimRef } from "@/lib/claims";
import { AddToJournalButton, InYourJournal } from "./add-to-journal-button";
import { withDrizzle } from "@/lib/db";

// The Share Page and set page footer. On a personal or set link with sunsets still to claim
// (Phase 4g, Build Spec 2.1): "Steve, you're in 8 of Louise's sunsets", three small photos and
// "+5", and Start your own sunset Journal (or "Add them to your Journal" when already signed in).
// Otherwise the MVP footer (PRD 6.12a). A plain link, not <Link>: prefetching would count as a tap.
export async function JoinFooter({ joinHref, claim, shareId = null }: { joinHref: string; claim: ClaimRef | null; shareId?: string | null }) {
  const viewer = claim || shareId ? await getCurrentUser().catch(() => null) : null;
  const found = claim ? await withDrizzle((db) => findClaimable(db, claim, viewer?.id ?? null)) : null;
  const items = found?.items ?? [];

  // Later links (Phase 4g, decision 2): someone signed in can keep this one with one tap. Nothing
  // is copied without it.
  const addable = viewer && shareId && items.length === 0 ? await withDrizzle((db) => addableShare(db, shareId, viewer.id)) : null;
  // Already theirs (added here, or claimed): say so, never "Start your own sunset Journal". Adding
  // refreshes this page, so this is also what replaces the button straight after the tap.
  const copy = viewer && shareId && items.length === 0 && !addable ? await withDrizzle((db) => sharedCopy(db, shareId, viewer.id)) : null;
  if ((addable || copy) && shareId) {
    return (
      <footer className="mt-4 flex flex-col items-start gap-3 border-t border-divider pt-5">
        <h2 className="font-serif text-title-3">Keep it in your Journal</h2>
        {addable ? (
          <>
            <p>{addable.ownerName ? `With ${addable.ownerName}'s story. It's yours to keep.` : "With its story. It's yours to keep."}</p>
            <AddToJournalButton shareId={shareId} />
          </>
        ) : (
          <InYourJournal entryId={copy!} />
        )}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
          <span className="text-caption text-ink-muted">Shared from</span>
          <Logo width={110} />
        </p>
      </footer>
    );
  }

  if (!claim || !found || items.length === 0) {
    return (
      <footer className="mt-4 flex flex-col items-start gap-3 border-t border-divider pt-5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-caption text-ink-muted">Shared from</span>
          <Logo width={132} />
        </p>
        {/* PRD 6.12a: what Sunset Soul is, in one sentence, before the link. */}
        <p className="font-serif text-title-3">Keep your sunsets and the stories behind them.</p>
        <a href={joinHref} className="inline-flex min-h-12 items-center text-label underline">
          Start your own sunset Journal
        </a>
      </footer>
    );
  }

  if (!isBot((await headers()).get("user-agent"))) {
    const { distinctId, properties } = anonymous({ sunsets: items.length, set: claim.kind === "set", signed_in: viewer !== null });
    await track("claim_invite_shown", viewer?.id ?? distinctId, properties);
  }
  const one = items.length === 1;
  const owner = found.ownerName || "this";
  const ownerOf = found.ownerName ? `${found.ownerName}'s` : "these";
  const c = encodeURIComponent(formatClaimRef(claim));
  const shown = items.slice(0, 3);
  return (
    <footer className="mt-4 flex flex-col items-start gap-3 border-t border-divider pt-5">
      <h2 className="font-serif text-title-3">
        {one ? `${found.personName}, you're in ${found.ownerName ? `${owner}'s` : "this"} sunset` : `${found.personName}, you're in ${items.length} of ${ownerOf} sunsets`}
      </h2>
      <div aria-hidden className="flex items-center gap-2">
        {shown.map((item) => (
          // eslint-disable-next-line @next/next/no-img-element -- small photos, served as is
          <img key={item.entryId} src={`/claim/photo/${item.entryId}?c=${c}`} alt="" className="size-14 rounded-ss-sm object-cover" />
        ))}
        {items.length > shown.length && <span className="text-label text-ink-muted">+{items.length - shown.length}</span>}
      </div>
      <p>
        {viewer
          ? one
            ? "Keep it in your Journal, with its story."
            : "Keep them in your Journal, each with its story."
          : one
            ? "Start your own sunset Journal and it'll be waiting for you."
            : "Start your own sunset Journal and they'll be waiting for you."}
      </p>
      <a href={joinHref} className="inline-flex min-h-12 items-center text-label underline">
        {viewer ? (one ? "Add it to your Journal" : "Add them to your Journal") : "Start your own sunset Journal"}
      </a>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
        <span className="text-caption text-ink-muted">Shared from</span>
        <Logo width={110} />
      </p>
    </footer>
  );
}
