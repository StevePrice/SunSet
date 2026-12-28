import Link from "next/link";
import { camera, Icon } from "@/components/app-nav";
import { buttonClass } from "@/components/button";
import { LocalDate } from "@/components/local-date";
import { PhotoCard } from "@/components/photo-card";
import type { ExploreItem } from "@/lib/explore";
import { REACTION_KINDS, type ReactionCounts } from "@/lib/reaction-input";
import { REACTION_EMOJI } from "@/components/reaction-icons";

/** "7 reactions": how many, never who (MVP PRD 6.14). */
export function reactionsText(n: number): string | null {
  return n ? `${n} ${n === 1 ? "reaction" : "reactions"}` : null;
}

/**
 * A sunset on Explore (K1, K10), and the preview in Before you post (K3): the photo, then the
 * first name and town, the date, the title and the first lines of the story. Nothing on the photo,
 * and no level or score.
 */
export function ExploreCard({
  item,
  photoSrc,
  showDate = true,
  reactions = true,
}: {
  item: Pick<ExploreItem, "firstName" | "placeName" | "takenAt" | "timeZone" | "title" | "story" | "photoWidth" | "photoHeight" | "reactionCount">;
  photoSrc: string;
  showDate?: boolean;
  reactions?: boolean;
}) {
  const count = reactions ? reactionsText(item.reactionCount) : null;
  return (
    <>
      <PhotoCard src={photoSrc} alt={item.title ?? item.story ?? "A sunset on Explore"} width={item.photoWidth} height={item.photoHeight} loading="lazy" />
      <span className="mt-1">
        <span className="font-bold">{item.firstName}</span>
        {item.placeName && ` · ${item.placeName}`}
      </span>
      {showDate && (
        <span className="text-caption text-ink-muted">
          <LocalDate iso={item.takenAt.toISOString()} timeZone={item.timeZone} />
        </span>
      )}
      {item.title && <span className="font-serif text-title-3">{item.title}</span>}
      {item.story && <span className="ss-story line-clamp-3 whitespace-pre-line text-ink-story">{item.story}</span>}
      {count && <span className="text-caption text-ink-muted">{count}</span>}
    </>
  );
}

/** "What did your sunset look like this week?" and New sunset: the end of Explore (K10), and under every opened sunset (K2). */
export function NewSunsetPrompt({ heading }: { heading?: string }) {
  return (
    <section className="flex flex-col gap-4 rounded-ss-lg bg-surface-raised p-6">
      {heading ? (
        <>
          <h2 className="font-serif text-title-2">{heading}</h2>
          <p className="-mt-2">What did your sunset look like this week?</p>
        </>
      ) : (
        <h2 className="font-serif text-title-2">What did your sunset look like this week?</h2>
      )}
      <Link href="/journal/new?from=explore" className={buttonClass("action", "w-full gap-2")}>
        <Icon>{camera}</Icon>
        New sunset
      </Link>
    </section>
  );
}

/** "3 reactions: 👍 1 · ❤️ 2" (K5, M10): how many, then each kind that has any. */
export function reactionSummary(counts: ReactionCounts): string {
  const n = REACTION_KINDS.reduce((sum, k) => sum + counts[k], 0);
  if (!n) return "No reactions yet";
  const kinds = REACTION_KINDS.filter((k) => counts[k] > 0).map((k) => `${REACTION_EMOJI[k]} ${counts[k]}`);
  return `${reactionsText(n)}: ${kinds.join(" · ")}`;
}
