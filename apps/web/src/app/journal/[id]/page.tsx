import { getCloudflareContext } from "@opennextjs/cloudflare";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { listAdditions } from "@/lib/additions";
import { friendsStatus } from "@/lib/friends-status";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getEntry } from "@/lib/entries";
import { getLevel, nextOnceNumber, onceLine, showQuietLevelsLink } from "@/lib/levels";
import { getStorySettings, storyHelpAllowed } from "@/lib/settings";
import { namesForEntry } from "@/lib/people";
import { reactionTotals } from "@/lib/reactions";
import { getScore } from "@/lib/scores";
import { getShareForEntry } from "@/lib/shares";
import { entryHasStory } from "@/lib/share-message";
import { markEntryResponsesSeen } from "@/lib/responses";
import { getOwnPost, markExploreReactionsSeen } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";
import { listClips } from "@/lib/story/clips";
import { formatDuration } from "@/lib/story/voice";
import { AppHeader, compass, Icon } from "@/components/app-nav";
import { reactionSummary } from "@/components/explore-card";
import { BottomBar } from "@/components/bottom-bar";
import { buttonClass, ButtonLink } from "@/components/button";
import { LocalDate } from "@/components/local-date";
import { SunriseIcon, SunriseMark } from "@/components/sky-moment";
import { NameLink } from "@/components/people";
import { PhotoCard } from "@/components/photo-card";
import { ScoreProvider } from "@/components/score-card";
import { SharedBy } from "@/components/shared-by";
import { ShareIcon } from "@/components/share-icon";
import { track } from "@/lib/analytics";
import { listCopiedClips } from "@/lib/claims";
import { AddedToStory } from "./added-to-story";
import { reactionsOnKept } from "@/lib/sent-backs";
import { REACTION_LABELS } from "@/lib/reaction-input";
import { ReactionIcon } from "@/components/reaction-icons";
import { CopyStory } from "./copy-story";
import { DeleteEntryButton } from "./entry-controls";
import { FillTitle } from "./fill-title";
import { LevelCard, ScoreDetails } from "./level-card";
import { HearYourVoice } from "./recording";
import { RemoveFromExplore } from "./remove-from-explore";
import { ShareButton } from "./share-button";

export const metadata = { title: "Sunset · Sunset Soul" };

// Entry Detail (Phase 4e, Build Spec 3.6), top to bottom: photo, title, date ("· Sunrise" for
// sunrises, PRD 6.11c) and place, the level card (rarity levels),
// story (or Add your story), "Hear it in your own voice", Edit, Share, the Afterglow row, Score
// details, Delete. Editing the story, recordings and "What you said" are on the Edit page; the
// link settings are in Afterglow.
export default async function EntryPage(props: PageProps<"/journal/[id]">) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const found = await withDrizzle(async (db) => {
    const entry = await getEntry(db, user.id, id);
    if (!entry) return null;
    const [score, levels, onceNumber, quietLink, settings, share, totals, clips, names, additions, copiedClips, explore, post, kept] = await Promise.all([
      getScore(db, user.id, id),
      getLevel(db, user.id, id),
      nextOnceNumber(db, user.id, id),
      showQuietLevelsLink(db, user.id),
      getStorySettings(db, user.id),
      getShareForEntry(db, user.id, id),
      reactionTotals(db, user.id),
      listClips(db, user.id, id),
      namesForEntry(db, user.id, id),
      listAdditions(db, user.id, id),
      entry.copy ? listCopiedClips(db, user.id, id) : [],
      // Explore (PRD 6.14): copies of a friend's sunset can't be posted.
      entry.copy ? false : canSeeExplore(db, user.id),
      getOwnPost(db, user.id, id),
      // A sunset this person sent a friend and then kept (Phase 4g, 1.4): the friend's reactions.
      reactionsOnKept(db, user.id, id),
      // Opening the sunset sees what friends sent so far, and Explore reactions (PRD 6.9b): its tag and card go.
      markEntryResponsesSeen(db, user.id, id),
      markExploreReactionsSeen(db, user.id, id),
    ]);
    return {
      entry,
      score,
      levels,
      onceText: onceLine(onceNumber),
      quietLink,
      voice: storyHelpAllowed(settings),
      share,
      reactionCount: totals.get(id) ?? 0,
      clips: clips.map((c) => ({ id: c.id, durationMs: c.durationMs })),
      names,
      additions,
      copiedClips,
      explore,
      post,
      kept,
    };
  });
  if (!found) notFound();
  const { entry, score, levels, onceText, quietLink, voice, share, reactionCount, clips, names, additions, copiedClips, explore, post, kept } = found;
  // A copy (Phase 4g, Build Spec 2.7): the sharer's story and what he added; no level or score.
  const copy = entry.copy;
  if (copy) await track("copy_opened", user.id, { added: copy.added, voice: copiedClips.some((c) => c.role === "owner") });
  const { env } = await getCloudflareContext({ async: true });
  const place = entry.placeName;
  // The "See what friends sent" row's second line (4f Build Spec 1.2). Reactions stay after Stop
  // sharing, so a sunset with reactions but no link was shared before.
  const afterglowStatus = friendsStatus(share !== null, reactionCount, additions.length);

  return (
    <main className="flex w-full flex-1 flex-col pb-8">
      {/* The header, then the photo edge to edge: the only full-bleed photo in the app. */}
      <div className="mx-auto w-full max-w-2xl px-4 pt-2 pb-2">
        <AppHeader back={{ href: "/journal", label: "Journal" }} />
      </div>
      <PhotoCard
        src={`/api/photos/${entry.id}/display`}
        alt={entry.story ?? "Your sunset"}
        width={entry.photoWidth}
        height={entry.photoHeight}
        bleed
      />
      {/* The photo and story lead; the rarity level card sits under the date (Special and up get a
          badge) and the numbers stay in Score details near the bottom. Keyed on the level, so a
          change (a moment added, Undo) starts fresh and plays its reveal. */}
      <ScoreProvider
        key={`${levels?.level}-${levels?.moment}-${levels?.called}`}
        entryId={entry.id}
        initial={{ ...(score ?? { status: "none" }), levels }}
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-5">
          <div className="flex flex-col gap-1">
            {entry.title ? (
              <>
                <h1 className="font-serif text-title-2">{entry.title}</h1>
                <p className="text-caption text-ink-muted">
                  <LocalDate iso={entry.takenAt.toISOString()} timeZone={entry.timeZone} />
                  <SunriseMark moment={entry.skyMoment} />
                  {place && ` · ${place}`}
                </p>
              </>
            ) : (
              <>
                <h1 className="font-serif text-title-2">
                  <LocalDate iso={entry.takenAt.toISOString()} timeZone={entry.timeZone} />
                </h1>
                {(place || entry.skyMoment === "sunrise") && (
                  <p className="text-caption text-ink-muted">
                    {entry.skyMoment === "sunrise" && (
                      <span className="inline-flex items-baseline gap-1">
                        <span className="self-center">
                          <SunriseIcon size={15} />
                        </span>
                        Sunrise
                      </span>
                    )}
                    {entry.skyMoment === "sunrise" && place && " · "}
                    {place}
                  </p>
                )}
              </>
            )}
            {copy && <SharedBy copy={copy} className="mt-1" />}
            {/* Who's in it (4f-2, Build Spec 2.6): each name opens Sunsets with [Name]. Owner-only. */}
            {names.length > 0 && (
              <div className="my-2 flex flex-wrap items-center gap-3">
                <span className="text-caption text-ink-muted">With</span>
                {names.map((name) => (
                  <NameLink key={name} name={name} icon />
                ))}
              </div>
            )}
            {!copy && <LevelCard onceLine={onceText} voice={voice} quietLink={quietLink} />}
          </div>

          {copy ? (
            <CopyStory entryId={entry.id} copy={copy} story={entry.story} clips={copiedClips} />
          ) : entry.story ? (
            <p className="ss-story whitespace-pre-wrap text-ink-story">{entry.story}</p>
          ) : (
            <Link href={`/journal/${entry.id}/story`} className={buttonClass("secondary", "self-start")}>
              Add your story
            </Link>
          )}

          {clips.length > 0 && (
            <HearYourVoice
              clips={clips.map((c) => `/api/clips/${c.id}`)}
              title="Hear it in your own voice"
              subtitle={`${formatDuration(clips.reduce((total, c) => total + c.durationMs, 0))} · Private until you share it`}
            />
          )}

          <Link href={`/journal/${entry.id}/edit`} className="inline-flex min-h-12 items-center gap-2 self-start text-label underline">
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z" />
              <path d="m15 5 4 4" />
            </svg>
            Edit
          </Link>

          <AddedToStory entryId={entry.id} additions={additions} headingClass="text-label font-bold" />

          {kept && (
            <section aria-labelledby="kept-heading" className="flex flex-col gap-2 rounded-ss-lg bg-surface-raised p-4">
              <h2 id="kept-heading" className="text-label font-bold">
                You sent this to {kept.ownerName}
              </h2>
              {kept.reactions.length ? (
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {kept.reactions.map((kind) => (
                    <li key={kind} className="flex items-center gap-1">
                      <ReactionIcon kind={kind} />
                      {REACTION_LABELS[kind]}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-caption text-ink-muted">When {kept.ownerName} reacts, you&apos;ll see it here.</p>
              )}
            </section>
          )}

          {/* Share with family and friends, and Post to Explore, each with what it does under it (#97, M5).
              Before you share (4f-3) only when there's something to ask: names, or a spoken story. */}
          <div className="flex flex-col gap-2">
            {names.length > 0 || clips.length > 0 ? (
              <ButtonLink href={`/journal/${entry.id}/share`} variant="action" className="w-full">
                <ShareIcon />
                Share with family and friends
              </ButtonLink>
            ) : (
              <ShareButton
                entryId={entry.id}
                initialUrl={share && `${env.BETTER_AUTH_URL}/s/${share.id}`}
                label="Share with family and friends"
                icon={<ShareIcon />}
                hasStory={entryHasStory(entry)}
              />
            )}
            <p className="text-center text-caption text-ink-muted">Send a private link by text or email. Only people with the link can see it.</p>
          </div>

          {/* Post to Explore (PRD 6.14, K4): quieter, under Share. Once live, "On Explore" (K5). */}
          {explore &&
            (post?.status === "live" ? (
              <section aria-labelledby="on-explore" className="flex flex-col gap-2 rounded-ss-lg border-[1.5px] border-border-subtle px-5 py-4">
                <h2 id="on-explore" className="flex items-center gap-2 font-serif text-title-3">
                  <Icon>{compass}</Icon>
                  On Explore
                </h2>
                <p>{reactionSummary(post.counts)}</p>
                <p className="text-caption text-ink-muted">
                  Everyone on Sunset Soul can see it, {post.withStory ? "with your story" : "without your story"}.
                </p>
                <RemoveFromExplore entryId={entry.id} />
              </section>
            ) : (
              <div className="flex flex-col gap-2">
                <ButtonLink href={`/journal/${entry.id}/post`} className="w-full gap-2">
                  <Icon>{compass}</Icon>
                  Post to Explore
                </ButtonLink>
                <p className="text-center text-caption text-ink-muted">Everyone on Sunset Soul can see it in Explore.</p>
              </div>
            ))}

          <Link
            href={`/journal/${entry.id}/afterglow`}
            className="flex min-h-12 items-center justify-between gap-3 rounded-ss-lg bg-surface-raised px-5 py-3"
          >
            <span className="flex flex-col">
              <span className="font-serif text-title-3">See what friends sent</span>
              <span className="text-caption text-ink-muted">{afterglowStatus}</span>
            </span>
            <span aria-hidden className="text-ink-muted">
              ›
            </span>
          </Link>

          {!copy && <ScoreDetails onceLine={onceText} />}
          <DeleteEntryButton id={entry.id} label={copy ? "Delete from my Journal" : undefined} />
        </div>
      </ScoreProvider>
      {!entry.title && !copy && <FillTitle entryId={entry.id} />}
      <BottomBar current="journal" />
    </main>
  );
}

