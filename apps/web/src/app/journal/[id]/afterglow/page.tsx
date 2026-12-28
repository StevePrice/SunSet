import { getCloudflareContext } from "@opennextjs/cloudflare";
import { notFound, redirect } from "next/navigation";
import { listAdditions } from "@/lib/additions";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getEntry } from "@/lib/entries";
import { inviteLink } from "@/lib/invite-message";
import { inviteCardOpen, markInviteCardShown } from "@/lib/invites";
import { FRIEND_REACTIONS, REACTION_LABELS, reactionLabel, shownKinds } from "@/lib/reaction-input";
import { getAfterglow } from "@/lib/reactions";
import { namesForEntry } from "@/lib/people";
import { entryHasStory } from "@/lib/share-message";
import { markEntryResponsesSeen } from "@/lib/responses";
import { listClips } from "@/lib/story/clips";
import { ButtonLink } from "@/components/button";
import { getShareForEntry, recipientVisitorIds, shareVoiceLinks } from "@/lib/shares";
import { LocalDate } from "@/components/local-date";
import { AppHeader } from "@/components/app-nav";
import { savedBy } from "@/lib/friend-notices";
import { markSentBacksSeen, sentBacksForEntry } from "@/lib/sent-backs";
import { SentBackPanel } from "@/components/sent-back-panel";
import { BottomBar } from "@/components/bottom-bar";
import { InviteCard } from "@/components/invite-card";
import { PhotoCard } from "@/components/photo-card";
import { ReactionIcon } from "@/components/reaction-icons";
import { AddedToStory } from "../added-to-story";
import { LinkSettings } from "../link-settings";
import { ShareButton } from "../share-button";
import { RemoveButton } from "./remove-button";

export const metadata = { title: "From your friends · Sunset Soul" };

// What friends sent for one entry (PRD 6.9b): totals, what they added to the story (4f-4), who
// reacted, their notes. Owner only. Once a friend has responded, the one-time invite card (PRD
// 6.12d) shows here until it's dismissed or used.
export default async function AfterglowPage(props: PageProps<"/journal/[id]/afterglow">) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const found = await withDrizzle(async (db) => {
    const entry = await getEntry(db, user.id, id);
    if (!entry) return null;
    const [afterglow, share, names, clips, additions, saved, sentBacks] = await Promise.all([
      getAfterglow(db, user.id, id),
      getShareForEntry(db, user.id, id),
      namesForEntry(db, user.id, id),
      listClips(db, user.id, id),
      listAdditions(db, user.id, id),
      savedBy(db, user.id, [id]),
      sentBacksForEntry(db, user.id, id),
      // What friends sent is on this screen, so it's all seen now (PRD 6.9b).
      markEntryResponsesSeen(db, user.id, id),
    ]);
    const [inPhoto, voice] = share
      ? await Promise.all([recipientVisitorIds(db, share.id), shareVoiceLinks(db, share.id)])
      : [new Set<string>(), { normal: false, people: [] }];
    // Share again goes through Before you share when there's something to ask (4f-3).
    const askFirst = names.length > 0 || clips.length > 0;
    // A happy moment: a friend has reacted, written back or added to the story.
    const friendResponded = (afterglow?.people.length ?? 0) > 0 || additions.length > 0;
    // Sunsets sent back for this one (Phase 4g, 2.9) are on screen, so they're not new any more.
    await markSentBacksSeen(db, user.id, sentBacks.map((s) => s.id));
    const invite = friendResponded && (await inviteCardOpen(db, user.id));
    const firstInvite = invite && (await markInviteCardShown(db, user.id));
    return (
      afterglow && {
        entry,
        afterglow,
        share,
        inPhoto,
        voice: clips.length ? voice : { normal: false, people: [] },
        askFirst,
        additions,
        invite,
        firstInvite,
        savedNames: saved.get(id) ?? [],
        sentBacks,
      }
    );
  });
  if (!found) notFound();
  const { entry, afterglow, share, inPhoto, voice, askFirst, additions, invite, firstInvite, savedNames, sentBacks } = found;
  if (firstInvite) await track("invite_card_shown", user.id);
  if ((await props.searchParams).from === "notice") await track("response_card_opened", user.id, { set: false });
  const { env } = await getCloudflareContext({ async: true });

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <AppHeader back={{ href: `/journal/${entry.id}`, label: "Back" }} />
      <header className="flex flex-col gap-1">
        {/* "Afterglow" is the team's internal name for this screen; it never appears in the app. */}
        <h1 className="font-serif text-title-1">From your friends</h1>
      </header>

      <div className="flex items-center gap-4">
        <PhotoCard src={`/api/photos/${entry.id}/thumb`} alt="" square corners="sm" className="w-20 shrink-0" />
        <div className="flex flex-col gap-1">
          <p className="font-serif text-title-3">{entry.title ?? <LocalDate iso={entry.takenAt.toISOString()} timeZone={entry.timeZone} />}</p>
          {/* Phase 4g, 2.9: someone started a Journal with it. */}
          {savedNames.map((name) => (
            <p key={name} className="flex items-center gap-1 text-caption text-ink-muted">
              <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {name} saved this to their own Journal
            </p>
          ))}
        </div>
      </div>

      {invite && (
        <InviteCard
          where="card"
          heading="Know someone who'd love this?"
          body="Invite them to keep their own sunsets and the stories behind them."
          link={inviteLink(env.BETTER_AUTH_URL)}
        />
      )}

      <dl className="grid grid-cols-2 gap-2">
        {/* The four friends can tap (#99), and Wish I was there too if any were sent before it retired. */}
        {shownKinds(FRIEND_REACTIONS, afterglow.counts).map((kind) => (
          <div key={kind} className="flex flex-col-reverse items-center gap-1 rounded-ss-lg bg-surface-raised p-3 text-center">
            <dt className="flex flex-col items-center gap-1 text-label">
              <ReactionIcon kind={kind} />
              {REACTION_LABELS[kind]}
            </dt>
            <dd className="font-serif text-title-1 tabular-nums">{afterglow.counts[kind]}</dd>
          </div>
        ))}
      </dl>

      {sentBacks.map((sentBack) => (
        <SentBackPanel key={sentBack.id} sentBack={sentBack} back={`/journal/${entry.id}/afterglow`} />
      ))}

      <AddedToStory entryId={entry.id} additions={additions} headingClass="font-serif text-title-2" />

      {afterglow.people.length === 0 ? (
        additions.length === 0 &&
        sentBacks.length === 0 && (
          <p className="text-ink-muted">
            No reactions yet. When friends react to your share link or add to the story, you&apos;ll see it here.
          </p>
        )
      ) : (
        <ul aria-label="Reactions and notes" className="flex flex-col divide-y divide-divider">
          {afterglow.people.map((person) => (
            <li key={person.visitorId} className="flex flex-col gap-2 py-4">
              <p className="text-label font-bold">{person.name}</p>
              {person.reactions.length > 0 && (
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {person.reactions.map((reaction) => (
                    <li key={reaction.id} className="flex items-center gap-1">
                      {reactionLabel(reaction.kind, inPhoto.has(person.visitorId))}
                      <RemoveButton
                        entryId={entry.id}
                        target={{ reactionId: reaction.id }}
                        label={`Remove ${person.name}'s ${reactionLabel(reaction.kind, inPhoto.has(person.visitorId))}`}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {person.note && (
                <div className="flex items-start justify-between gap-2">
                  <p className="ss-story text-ink-story">&ldquo;{person.note.body}&rdquo;</p>
                  <RemoveButton entryId={entry.id} target={{ noteId: person.note.id }} label={`Remove ${person.name}'s note`} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {share ? (
        <>
          {askFirst ? (
            <ButtonLink href={`/journal/${entry.id}/share`} variant="action" className="w-full">
              Share again
            </ButtonLink>
          ) : (
            <ShareButton entryId={entry.id} initialUrl={`${env.BETTER_AUTH_URL}/s/${share.id}`} label="Share again" hasStory={entryHasStory(entry)} />
          )}
          <LinkSettings entryId={entry.id} share={{ url: `${env.BETTER_AUTH_URL}/s/${share.id}`, place: share.place }} voice={voice} />
        </>
      ) : (
        <section className="flex flex-col gap-3">
          <p className="text-ink-muted">Not shared. Share it to get a new link friends can open and react to.</p>
          {askFirst ? (
            <ButtonLink href={`/journal/${entry.id}/share`} variant="action" className="w-full">
              Share with family and friends
            </ButtonLink>
          ) : (
            <ShareButton entryId={entry.id} initialUrl={null} label="Share with family and friends" hasStory={entryHasStory(entry)} />
          )}
        </section>
      )}
      <BottomBar current="journal" />
    </main>
  );
}
