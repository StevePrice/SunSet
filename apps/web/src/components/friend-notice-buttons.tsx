"use client";

import { useState, useTransition } from "react";
import { dismissFriendNoticeAction, notThemAction } from "@/app/journal/friend-notice-actions";

/** × on the card, or the small "Not Steve?" (which lets the team know). */
export function FriendNoticeButtons({ id, name, headline, part }: { id: string; name: string; headline: string; part: "close" | "not-them" }) {
  const [pending, startPending] = useTransition();
  const [told, setTold] = useState(false);
  if (part === "close") {
    return (
      <button
        type="button"
        aria-label={`Close: ${headline}`}
        disabled={pending}
        onClick={() => startPending(() => dismissFriendNoticeAction(id))}
        className="absolute top-2 right-2 inline-flex size-12 items-center justify-center text-ink disabled:opacity-50"
      >
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    );
  }
  if (told) return <span role="status" className="text-caption text-ink-muted">Thanks. We&apos;ll take a look.</span>;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startPending(async () => {
          await notThemAction(id);
          setTold(true);
        })
      }
      className="inline-flex min-h-12 items-center text-caption text-ink-muted underline disabled:opacity-50"
    >
      Not {name}?
    </button>
  );
}
