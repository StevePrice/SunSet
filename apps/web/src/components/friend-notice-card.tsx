import Link from "next/link";
import { PhotoCard } from "@/components/photo-card";
import { friendJoinedHeadline, type FriendNotice } from "@/lib/friend-notices";
import { FriendNoticeButtons } from "./friend-notice-buttons";

/**
 * The card at the top of Louise's Journal when someone starts a Journal with her sunsets (Phase
 * 4g, Build Spec 2.8, picture 34): "Steve started a Journal with 8 of your sunsets together.",
 * Sunsets with Steve, a small Not Steve?, and × to close.
 */
export function FriendNoticeCard({ notice }: { notice: FriendNotice }) {
  const headline = friendJoinedHeadline(notice.friendName, notice.count);
  return (
    <li className="relative flex items-center gap-4 rounded-ss-lg bg-surface-raised p-4 pr-14">
      {notice.photoEntryId && (
        <PhotoCard src={`/api/photos/${notice.photoEntryId}/thumb`} alt="" square corners="sm" className="w-20 shrink-0" />
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-serif text-title-3">{headline}</p>
        <div className="flex flex-wrap items-center gap-x-4">
          <Link
            href={`/journal/people/${encodeURIComponent(notice.personName)}`}
            className="inline-flex min-h-12 items-center text-label font-bold underline"
          >
            Sunsets with {notice.personName}
          </Link>
          <FriendNoticeButtons id={notice.id} name={notice.personName} headline={headline} part="not-them" />
        </div>
      </div>
      <FriendNoticeButtons id={notice.id} name={notice.personName} headline={headline} part="close" />
    </li>
  );
}
