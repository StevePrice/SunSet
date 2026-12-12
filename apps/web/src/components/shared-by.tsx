// "Shared by Louise" (Phase 4g, Build Spec 2.6–2.7): on a copy in the Journal and on its Entry
// Detail. A share arrow, not the sunrise mark, which is on the date line (MVP PRD 6.11c).
import type { EntryCopy } from "@/lib/entries";

export function SharedByIcon({ size = 16 }: { size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="inline-block shrink-0">
      <path d="M15 5l5 5-5 5" />
      <path d="M20 10H10a6 6 0 0 0-6 6v3" />
    </svg>
  );
}

export function SharedBy({ copy, className = "" }: { copy: EntryCopy; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-caption text-ink-muted ${className}`}>
      <SharedByIcon size={15} />
      Shared by {copy.sharedByName ?? "a friend"}
    </span>
  );
}

/** "Louise's story · What you added", the status line of a copy he added to. */
export function copyStatus(copy: EntryCopy): string | null {
  if (!copy.added) return null;
  return [copy.sharedStory ? `${copy.sharedByName ?? "Their"}'s story` : null, "What you added"].filter(Boolean).join(" · ");
}
