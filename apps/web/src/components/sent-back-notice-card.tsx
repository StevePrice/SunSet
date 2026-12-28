import Link from "next/link";
import { PhotoCard } from "@/components/photo-card";
import { sentBackHeadline, sentBackPath, type SentBackNotice } from "@/lib/sent-backs";
import { SentBackNoticeClose } from "./sent-back-notice-close";

/**
 * "Steve sent you a sunset" at the top of the owner's Journal (Phase 4g, Build Spec 2.8, picture
 * 34): the photo, See it, and × to close. One card per friend per day. Several go to Sent to you.
 */
export function SentBackNoticeCard({ notice }: { notice: SentBackNotice }) {
  const headline = sentBackHeadline(notice.name, notice.count);
  return (
    <li className="relative flex items-center gap-4 rounded-ss-lg bg-surface-raised p-4 pr-14">
      <PhotoCard src={`/api/sent-backs/${notice.newest.id}/thumb`} alt="" square corners="sm" className="w-20 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-serif text-title-3">{headline}</p>
        <Link
          href={notice.count === 1 ? sentBackPath(notice.newest) : "/account/sent-to-you"}
          className="inline-flex min-h-12 items-center self-start text-label font-bold underline"
        >
          See it
        </Link>
      </div>
      <SentBackNoticeClose ids={notice.ids} headline={headline} />
    </li>
  );
}
