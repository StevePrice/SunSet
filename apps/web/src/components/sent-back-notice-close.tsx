"use client";

import { useTransition } from "react";
import { closeSentBackNoticeAction } from "@/app/account/sent-to-you/actions";

/** × on "Steve sent you a sunset": the card goes; the sunsets stay new in Sent to you. */
export function SentBackNoticeClose({ ids, headline }: { ids: string[]; headline: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={`Close: ${headline}`}
      disabled={pending}
      onClick={() => start(() => closeSentBackNoticeAction(ids))}
      className="absolute top-2 right-2 inline-flex size-12 items-center justify-center text-ink disabled:opacity-50"
    >
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
