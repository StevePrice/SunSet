/* eslint-disable @next/next/no-img-element -- the owner's own photo, served by /api/photos. */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { notFound, redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { ShareIcon } from "@/components/share-icon";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getEntry } from "@/lib/entries";
import { namesForEntry } from "@/lib/people";
import { entryHasStory } from "@/lib/share-message";
import { getShareForEntry } from "@/lib/shares";
import { listClips } from "@/lib/story/clips";
import { ShareButton } from "../share-button";
import { AskAboutEmails } from "./ask-about-emails";

export const metadata = { title: "On its way · Sunset Soul" };

// "Your sunset is on its way" (beta fix #96, design M4), after the share menu finished. The phone
// only says the menu finished, not that anything arrived, so it never says "sent" or "delivered".
// The one-time "Want an email when someone responds?" (K7) opens on top.
export default async function OnItsWayPage(props: PageProps<"/journal/[id]/on-its-way">) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const found = await withDrizzle(async (db) => {
    const entry = await getEntry(db, user.id, id);
    if (!entry) return null;
    const [names, clips, share] = await Promise.all([namesForEntry(db, user.id, id), listClips(db, user.id, id), getShareForEntry(db, user.id, id)]);
    return { entry, names, clips, share };
  });
  if (!found) notFound();
  const { entry, names, clips, share } = found;
  // Not shared (or the link was stopped): nothing is on its way.
  if (!share) redirect(`/journal/${id}`);
  const { env } = await getCloudflareContext({ async: true });
  const sunrise = entry.skyMoment === "sunrise";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-8 pb-8">
      <div className="flex flex-1 flex-col items-center gap-6 text-center">
        {/* A white print in both themes, as in M4: on-action is the one white role. */}
        <figure aria-hidden className="relative w-full max-w-72 -rotate-3 rounded-ss-sm bg-on-action p-3 pb-4 shadow-lg">
          <img src={`/api/photos/${id}/display`} alt="" className="aspect-square w-full rounded-[2px] object-cover" />
          {entry.title && <figcaption className="pt-3 font-serif text-title-3 text-on-reaction italic">{entry.title}</figcaption>}
          <span className="absolute -top-5 -right-5 flex size-14 items-center justify-center rounded-full bg-reaction-selected text-on-reaction">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
        </figure>
        <h1 className="font-serif text-title-1 text-balance">Your {sunrise ? "sunrise" : "sunset"} is on its way</h1>
        <p className="text-ink-muted">When family and friends react or write back, you&apos;ll see it in your Journal.</p>
      </div>
      <div className="flex flex-col gap-3">
        <ButtonLink href={`/journal/${id}`} variant="action" className="w-full">
          Back to your {sunrise ? "sunrise" : "sunset"}
        </ButtonLink>
        {/* Like Share on Entry Detail: Before you share when there's something to ask. */}
        {names.length > 0 || clips.length > 0 ? (
          <ButtonLink href={`/journal/${id}/share`} className="w-full">
            <ShareIcon />
            Share with someone else
          </ButtonLink>
        ) : (
          <ShareButton
            entryId={id}
            initialUrl={`${env.BETTER_AUTH_URL}/s/${share.id}`}
            label="Share with someone else"
            variant="secondary"
            icon={<ShareIcon />}
            hasStory={entryHasStory(entry)}
          />
        )}
      </div>
      <AskAboutEmails />
    </main>
  );
}
