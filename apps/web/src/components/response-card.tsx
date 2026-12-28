import Link from "next/link";
import { LocalDate } from "@/components/local-date";
import { PhotoCard } from "@/components/photo-card";
import { CloseResponseCard } from "@/components/response-card-close";
import { exploreHeadline, noticeHeadline } from "@/lib/response-notice-text";
import { noticePath, type ResponseNotice } from "@/lib/responses";

// A card at the top of the Journal when someone responds (MVP PRD 6.9b, design K6): "Steve loved
// your sunset ❤️", the sunset's title, and See it, which goes straight to what they sent. × closes
// it until something newer comes in. Phase 4g's "Louise is told" notices can use the same card.
export function ResponseCard({ notice }: { notice: ResponseNotice }) {
  const { target: t } = notice;
  const headline = t.kind === "explore" ? { text: exploreHeadline(notice.responders.length), emoji: null } : noticeHeadline(notice.responders, notice.thing);
  const target = t.kind === "entry" ? { entryId: t.entryId } : t.kind === "explore" ? { postId: t.postId } : { setId: t.setId };
  return (
    <li className="relative flex items-center gap-4 rounded-ss-lg bg-surface-raised p-4 pr-14">
      <PhotoCard src={`/api/photos/${notice.photoEntryId}/thumb`} alt="" square corners="sm" className="w-20 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-serif text-title-3">
          {headline.text}
          {headline.emoji && <span aria-hidden> {headline.emoji}</span>}
        </p>
        <p className="text-caption text-ink-muted">{notice.title ?? <LocalDate iso={notice.takenAt.toISOString()} timeZone={notice.timeZone} />}</p>
        <Link href={`${noticePath(notice)}?from=notice`} className="inline-flex min-h-12 items-center self-start text-label font-bold underline">
          See it
        </Link>
      </div>
      <CloseResponseCard target={target} label={`Close: ${headline.text}`} />
    </li>
  );
}
