import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { CLAIM_COOKIE, parseClaimCookie } from "@/lib/claims";
import { KEEP_COOKIE } from "@/lib/keep-cookie";
import { listEntries } from "@/lib/entries";
import { track } from "@/lib/analytics";
import {
  JOURNAL_SHOW_COOKIE,
  JOURNAL_VIEW_COOKIE,
  isBest,
  journalHref,
  parseJournalShow,
  parseJournalView,
  photosCount,
  type JournalShow,
  type JournalView,
} from "@/lib/journal-view";
import { hasPeopleIn, nameChips, namesByEntry } from "@/lib/people";
import { reactionTotals } from "@/lib/reactions";
import { newTag } from "@/lib/response-notice-text";
import { listResponseNotices, responseTags } from "@/lib/responses";
import { listSharedEntryIds } from "@/lib/shares";
import { canSeeExplore } from "@/lib/explore-access";
import { listFriendNotices, savedBy, savedLine } from "@/lib/friend-notices";
import { FriendNoticeCard } from "@/components/friend-notice-card";
import { SentBackNoticeCard } from "@/components/sent-back-notice-card";
import { listSentBackNotices } from "@/lib/sent-backs";
import { ButtonLink } from "@/components/button";
import { LevelBadge } from "@/components/level-mark";
import { Logo } from "@/components/logo";
import { LocalDate } from "@/components/local-date";
import { SunriseMark } from "@/components/sky-moment";
import { AppHeader } from "@/components/app-nav";
import { BottomBar } from "@/components/bottom-bar";
import { NameLink, WithLine } from "@/components/people";
import { PhotoCard } from "@/components/photo-card";
import { ResponseCard } from "@/components/response-card";
import { copyStatus, SharedBy } from "@/components/shared-by";
import { PhotoGrid } from "./photo-grid";
import { RememberView } from "./remember-view";

export const metadata = { title: "Your Journal · Sunset Soul" };

export default async function JournalPage(props: PageProps<"/journal">) {
  const user = await getCurrentUser();
  // A confirmation link that expired or was used comes back here with ?error= (Better Auth sends
  // it to the callback); Sign in then says so and offers a new link (Sign In Build Spec, Part 3).
  if (!user) redirect((await props.searchParams).error ? "/sign-in?link=expired" : "/sign-in");
  // First sign-in without a first name (accounts made by email link or a social sign-in with no
  // name): ask for it once, so the Share Page can say "[Name] shared a sunset with you".
  if (!user.name.trim()) redirect("/welcome");
  const params = await props.searchParams;
  const cookieStore = await cookies();
  // Claim your sunsets (Phase 4g): someone who signed in from a personal link sees its sunsets
  // first, once. Sign-in always lands here, so this is the one place it's checked.
  const claim = parseClaimCookie(cookieStore.get(CLAIM_COOKIE)?.value);
  if (claim && !claim.offered) redirect("/claim");
  // Save it to my Journal (Phase 4g, 1.4): the sunset a friend sent becomes their first entry.
  if (cookieStore.get(KEEP_COOKIE)) redirect("/keep");
  const view = parseJournalView(params.view, cookieStore.get(JOURNAL_VIEW_COOKIE)?.value);
  const show = parseJournalShow(params.show, cookieStore.get(JOURNAL_SHOW_COOKIE)?.value);
  const [all, reactions, shared, names, chips, notices, explore, friendNotices, saved, sentBackNotices] = await withDrizzle((db) =>
    Promise.all([
      listEntries(db, user.id),
      reactionTotals(db, user.id),
      listSharedEntryIds(db, user.id),
      namesByEntry(db, user.id),
      nameChips(db, user.id),
      listResponseNotices(db, user.id),
      canSeeExplore(db, user.id),
      listFriendNotices(db, user.id),
      savedBy(db, user.id),
      listSentBackNotices(db, user.id),
    ]),
  );
  // Knowing when someone responds (PRD 6.9b, K6): cards at the top, and a tag on each sunset.
  const cards = notices.filter((n) => n.cardOpen);
  const tags = responseTags(notices);
  // With people: the people check said yes, or there are names. Pure sky: neither, sunrises and
  // sunsets alike (PRD 6.11d: no sunrise filter for now).
  const filtered = show === "all" ? all : all.filter((e) => hasPeopleIn(e, names.get(e.id)) === (show === "people"));
  // Show my best (rarity levels): Extraordinary and Once in a Lifetime, with the people filter, in
  // both views. In the URL only; offered once there's at least one.
  const bestCount = all.filter((e) => isBest(e.level)).length;
  const best = params.best === "1" && bestCount > 0;
  const entries = best ? filtered.filter((e) => isBest(e.level)) : filtered;
  if (params.best === "1") await track("show_best_toggled", user.id, { on: true, view, show });
  // Counts the filter being used (PRD 3: use of the With people filter), not plain visits.
  if (params.show === "people" || params.show === "pure") await track("journal_filtered", user.id, { show, view });
  const alt = (entry: (typeof entries)[number]) => entry.title ?? entry.story ?? entry.copy?.sharedStory ?? "A sunset from your Journal";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <AppHeader />
      <div className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="font-serif text-title-1">Your Journal</h1>
          {all.length > 0 && view === "photos" && <p className="text-caption text-ink-muted">{photosCount(entries)}</p>}
        </div>
        {cards.length + friendNotices.length + sentBackNotices.length > 0 && (
          <ul aria-label="New from friends" className="flex flex-col gap-4">
            {/* Phase 4g, 2.8: "Steve started a Journal with 8 of your sunsets together." */}
            {friendNotices.map((notice) => (
              <FriendNoticeCard key={notice.id} notice={notice} />
            ))}
            {/* Phase 4g, 2.8: "Steve sent you a sunset". */}
            {sentBackNotices.map((notice) => (
              <SentBackNoticeCard key={notice.newest.id} notice={notice} />
            ))}
            {cards.map((notice) => (
              <ResponseCard key={`${notice.target.kind}-${notice.target.kind === "set" ? notice.target.setId : notice.target.entryId}`} notice={notice} />
            ))}
          </ul>
        )}
        {all.length > 0 && (
          <>
            <ViewToggle view={view} show={show} />
            <ShowFilter view={view} show={show} best={best} />
            <RememberView view={view} show={show} />
            {bestCount > 0 &&
              (best ? (
                <p className="text-caption text-ink-muted">
                  Showing your best ·{" "}
                  <Link href={journalHref(view, show)} className="inline-flex min-h-12 items-center text-ink underline">
                    Show all
                  </Link>
                </p>
              ) : (
                <Link href={journalHref(view, show, true)} className="inline-flex min-h-12 items-center self-start text-caption underline">
                  Show my best ({bestCount})
                </Link>
              ))}
          </>
        )}
        {show === "people" && chips.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-caption text-ink-muted">Tap a name to see your sunsets together</p>
            <ul className="flex flex-wrap gap-3">
              {chips.map((chip) => (
                <li key={chip.name}>
                  <NameLink name={chip.name} count={chip.count} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {all.length > 0 && entries.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-ss-lg bg-surface-sunken px-6 py-10 text-center">
          {best ? (
            <>
              <h2 className="font-serif text-title-2">None of your best here yet</h2>
              <p>Your Extraordinary and Once in a Lifetime sunsets show here.</p>
            </>
          ) : (
            <>
              <h2 className="font-serif text-title-2">{show === "people" ? "No sunsets with people yet" : "Nothing in Pure sky yet"}</h2>
              <p>
                {show === "people"
                  ? "When a photo has people in it, add their names on its story screen and it shows here."
                  : "Sunsets and sunrises with nobody in the photo show here."}
              </p>
            </>
          )}
          <ButtonLink href={journalHref(view, "all")}>See all your sunsets</ButtonLink>
        </section>
      ) : entries.length === 0 ? (
        // Empty (Build Spec 3.4).
        <section className="flex flex-col items-center gap-4 rounded-ss-lg bg-surface-sunken px-6 py-10 text-center">
          <Logo layout="mark" width={72} />
          <h2 className="font-serif text-title-2">No sunsets yet</h2>
          <p>The next time one stops you in your tracks, save it here with the story behind it.</p>
          <ButtonLink href="/journal/new" variant="action" className="w-full max-w-sm">
            Save your first sunset
          </ButtonLink>
          <p className="text-caption text-ink-muted">A photo you took earlier works too.</p>
        </section>
      ) : null}
      {/* A new person's empty Journal (PRD 6.14, K16). */}
      {all.length === 0 && explore && (
        <Link href="/explore" className="inline-flex min-h-12 items-center self-center text-label font-bold underline">
          See sunsets from other people
        </Link>
      )}
      {entries.length === 0 ? null : view === "photos" ? (
        <PhotoGrid
          photos={entries.map((entry) => ({
            id: entry.id,
            takenAt: entry.takenAt.toISOString(),
            timeZone: entry.timeZone,
            alt: alt(entry),
            level: entry.level,
          }))}
        />
      ) : (
        // Stories: inset photo cards, 32pt apart.
        <ul className="flex flex-col gap-8">
          {entries.map((entry) => {
            const count = reactions.get(entry.id) ?? 0;
            const place = entry.placeName;
            const reactionText = count ? `${count} ${count === 1 ? "reaction" : "reactions"}` : null;
            const status = [
              entry.copy && copyStatus(entry.copy),
              shared.has(entry.id) ? ["Shared", reactionText].filter(Boolean).join(" · ") : reactionText,
              savedLine(saved.get(entry.id) ?? []),
            ]
              .filter(Boolean)
              .join(" · ");
            // A copy (Phase 4g): his own story if he wrote one, else the sharer's.
            const story = entry.story ?? entry.copy?.sharedStory ?? null;
            const responders = tags.get(entry.id);
            return (
              <li key={entry.id}>
                <Link href={`/journal/${entry.id}`} className="group flex flex-col gap-2">
                  <PhotoCard
                    src={`/api/photos/${entry.id}/display`}
                    alt={alt(entry)}
                    width={entry.photoWidth}
                    height={entry.photoHeight}
                    loading="lazy"
                    className="group-hover:opacity-90"
                  />
                  {responders && (
                    <span className="mt-1 self-start rounded-ss-pill bg-reaction-selected px-3 py-1 text-caption font-bold text-on-reaction">
                      {newTag(responders)}
                    </span>
                  )}
                  <span className="mt-1 text-caption text-ink-muted">
                    <LocalDate iso={entry.takenAt.toISOString()} timeZone={entry.timeZone} />
                    <SunriseMark moment={entry.skyMoment} />
                    {place && ` · ${place}`}
                  </span>
                  {/* Rarity levels: Special and up, on its own line under the date and place. */}
                  {entry.level != null && entry.level >= 1 && <LevelBadge level={entry.level} size="sm" className="self-start" />}
                  {entry.title && <span className="font-serif text-title-3">{entry.title}</span>}
                  {entry.copy && <SharedBy copy={entry.copy} />}
                  <WithLine names={names.get(entry.id) ?? []} />
                  {story && <span className="ss-story line-clamp-3 whitespace-pre-line text-ink-story">{story}</span>}
                  {status && <span className="text-caption text-ink-muted">{status}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <BottomBar current="journal" />
    </main>
  );
}

// The two-part toggle under the title and the filter under it: links styled as segmented
// controls, full width, so both choices are in the URL. The selected segment is a raised surface,
// not the action colour (New sunset is this screen's one action button).
function Segments<T extends string>({
  label,
  segments,
  current,
  href,
  columns,
}: {
  label: string;
  segments: { value: T; label: string }[];
  current: T;
  href: (value: T) => string;
  columns: string;
}) {
  return (
    <nav aria-label={label} className={`grid rounded-ss-pill border border-border-subtle bg-surface-sunken p-1 ${columns}`}>
      {segments.map((segment) => {
        const selected = segment.value === current;
        return (
          <Link
            key={segment.value}
            href={href(segment.value)}
            aria-current={selected ? "page" : undefined}
            className={`inline-flex min-h-12 items-center justify-center rounded-ss-pill border px-3 text-center text-label leading-tight ${
              selected ? "border-border-subtle bg-surface-raised font-bold text-ink" : "border-transparent text-ink-muted"
            }`}
          >
            {segment.label}
          </Link>
        );
      })}
    </nav>
  );
}

function ViewToggle({ view, show }: { view: JournalView; show: JournalShow }) {
  return (
    <Segments<JournalView>
      label="Journal view"
      segments={[
        { value: "stories", label: "Stories" },
        { value: "photos", label: "Photos" },
      ]}
      current={view}
      href={(v) => journalHref(v, show)}
      columns="grid-cols-2"
    />
  );
}

// Build Spec 1.3: column widths 0.8fr · 1.2fr · 1.2fr.
function ShowFilter({ view, show, best }: { view: JournalView; show: JournalShow; best: boolean }) {
  return (
    <Segments<JournalShow>
      label="Show"
      segments={[
        { value: "all", label: "All" },
        { value: "people", label: "With people" },
        { value: "pure", label: "Pure sky" },
      ]}
      current={show}
      href={(s) => journalHref(view, s, best)}
      columns="grid-cols-[0.8fr_1.2fr_1.2fr]"
    />
  );
}
