import Link from "next/link";
import { buttonClass } from "@/components/button";
import type { CopiedClip } from "@/lib/claims";
import type { EntryCopy } from "@/lib/entries";
import { formatDuration } from "@/lib/story/voice";
import { HearYourVoice } from "./recording";

const total = (clips: CopiedClip[]) => formatDuration(clips.reduce((sum, c) => sum + c.durationMs, 0));

// Entry Detail of a copy (Phase 4g, Build Spec 2.7, picture 33): the sharer's story, read-only,
// with their voice if it was included on the link; "What you added"; and his own story beside it.
export function CopyStory({
  entryId,
  copy,
  story,
  clips,
}: {
  entryId: string;
  copy: EntryCopy;
  /** His own story, if he wrote one. */
  story: string | null;
  clips: CopiedClip[];
}) {
  const sharer = copy.sharedByName ?? "Your friend";
  const theirs = clips.filter((c) => c.role === "owner");
  const mine = clips.filter((c) => c.role === "added");
  return (
    <>
      {(copy.sharedStory || theirs.length > 0) && (
        <section aria-labelledby="their-story" className="flex flex-col gap-3">
          <h2 id="their-story" className="text-label font-bold">
            {sharer}&apos;s story
          </h2>
          {theirs.length > 0 && (
            <HearYourVoice
              clips={theirs.map((c) => `/api/copied-clips/${c.id}`)}
              title={`Hear ${sharer} tell it`}
              subtitle={total(theirs)}
              playLabel={`${sharer}'s recording`}
            />
          )}
          {copy.sharedStory && <p className="ss-story whitespace-pre-wrap text-ink-story">{copy.sharedStory}</p>}
        </section>
      )}

      {copy.added && (
        <section aria-labelledby="you-added" className="flex flex-col gap-3 rounded-ss-lg bg-surface-raised p-5">
          <h2 id="you-added" className="font-serif text-title-3">
            What you added
          </h2>
          {mine.length > 0 && <HearYourVoice clips={mine.map((c) => `/api/copied-clips/${c.id}`)} title="Hear yourself tell it" subtitle={total(mine)} />}
          {copy.addedStory && <p className="ss-story whitespace-pre-wrap text-ink-story">&ldquo;{copy.addedStory}&rdquo;</p>}
        </section>
      )}

      {story ? (
        <section aria-labelledby="your-story" className="flex flex-col gap-3">
          <h2 id="your-story" className="text-label font-bold">
            Your story
          </h2>
          <p className="ss-story whitespace-pre-wrap text-ink-story">{story}</p>
        </section>
      ) : (
        <div className="flex flex-col gap-2">
          <Link href={`/journal/${entryId}/edit`} className={buttonClass("secondary", "self-start")}>
            Add your own story
          </Link>
          <p className="text-caption text-ink-muted">{sharer}&apos;s story stays as they wrote it. Yours sits beside it.</p>
        </div>
      )}
    </>
  );
}
