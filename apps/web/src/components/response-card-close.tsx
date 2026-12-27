"use client";

import { useTransition } from "react";
import { closeResponseCardAction, type CardTarget } from "@/app/journal/response-actions";

/** × on a Journal response card. */
export function CloseResponseCard({ target, label }: { target: CardTarget; label: string }) {
  const [pending, startPending] = useTransition();
  return (
    <button
      type="button"
      aria-label={label}
      disabled={pending}
      onClick={() => startPending(() => closeResponseCardAction(target))}
      className="absolute top-2 right-2 inline-flex size-12 items-center justify-center text-ink disabled:opacity-50"
    >
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
