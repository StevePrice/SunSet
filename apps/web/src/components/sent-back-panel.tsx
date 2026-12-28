import { HearYourVoice } from "@/app/journal/[id]/recording";
import { PhotoCard } from "@/components/photo-card";
import { formatTakenAt } from "@/lib/format";
import type { SentBack } from "@/lib/sent-backs";
import { formatDuration } from "@/lib/story/voice";
import { SentBackDelete } from "./sent-back-delete";
import { SentBackReactions } from "./sent-back-reactions";

/**
 * "Steve sent one back" (Phase 4g, Build Spec 2.9, picture 35): a friend's sunset and its story,
 * the owner's reactions, and Delete. On From your friends and on its own page from Sent to you.
 * Owner only.
 */
export function SentBackPanel({ sentBack, back, heading = "h2" }: { sentBack: SentBack; back: string; heading?: "h1" | "h2" }) {
  const { id, name } = sentBack;
  const Heading = heading;
  const sent = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(sentBack.sentAt);
  return (
    <section id={`sent-${id}`} aria-labelledby={`sent-${id}-heading`} className="flex scroll-mt-4 flex-col gap-4 rounded-ss-lg bg-surface-raised p-5">
      <div className="flex flex-col gap-1">
        <Heading id={`sent-${id}-heading`} className={heading === "h1" ? "font-serif text-title-1" : "font-serif text-title-2"}>
          {name} sent one back
        </Heading>
        <p className="text-caption text-ink-muted">
          Sent <time dateTime={sentBack.sentAt.toISOString()} title={formatTakenAt(sentBack.sentAt)}>{sent}</time> · Private to you
        </p>
        {sentBack.saved && <p className="text-caption text-ink-muted">{name} saved it to their own Journal</p>}
      </div>
      <PhotoCard src={`/api/sent-backs/${id}/display`} alt={sentBack.storyText ?? `A sunset from ${name}`} width={sentBack.photoWidth} height={sentBack.photoHeight} />
      {sentBack.spoken && (
        <HearYourVoice
          clips={[`/api/sent-backs/${id}/voice`]}
          title={`Hear ${name} tell it`}
          subtitle={`${formatDuration(sentBack.durationMs ?? 0)} · Private to you`}
          playLabel={`${name}'s recording`}
        />
      )}
      {sentBack.storyText && <p className="ss-story whitespace-pre-wrap text-ink-story">{sentBack.storyText}</p>}
      <div className="flex flex-col gap-2">
        <h3 className="text-label font-bold">Let {name} know you loved it</h3>
        <SentBackReactions id={id} initial={sentBack.reactions} />
        <p className="text-caption text-ink-muted">{name} sees your reactions after saving it to their own Journal.</p>
      </div>
      <SentBackDelete id={id} name={name} back={back} />
    </section>
  );
}
