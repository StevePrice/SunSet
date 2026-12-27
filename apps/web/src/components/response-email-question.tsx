"use client";

import { useCallback, useEffect, useState, useTransition, type ReactNode } from "react";
import { answerResponseEmailAction, responseEmailQuestionDueAction } from "@/app/journal/response-actions";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/button";

// "Want an email when someone responds?" (MVP PRD 6.9b, design K7): asked once, after someone
// shares a sunset for the first time. Nobody gets these emails without saying yes. Closing the
// sheet without answering (Escape) leaves it to ask again after the next share.

function MailIcon() {
  return (
    <span aria-hidden className="inline-flex size-14 items-center justify-center rounded-full bg-surface-sunken text-ink">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    </span>
  );
}

function ResponseEmailSheet({ onDone }: { onDone: () => void }) {
  const [pending, startPending] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  const answer = (yes: boolean) =>
    startPending(async () => {
      await answerResponseEmailAction(yes);
      onDone();
    });

  return (
    <BottomSheet labelledBy="response-email-title">
      <MailIcon />
      <h2 id="response-email-title" className="font-serif text-title-1">
        Want an email when someone responds?
      </h2>
      <p>We&apos;ll let you know when family or friends react to a sunset you shared with them, or write back.</p>
      <p>One email a day at most.</p>
      <div className="flex flex-col gap-3">
        <Button variant="action" className="w-full" disabled={pending} onClick={() => answer(true)}>
          Yes, please
        </Button>
        <Button className="w-full" disabled={pending} onClick={() => answer(false)}>
          No, thanks
        </Button>
      </div>
      <p className="text-center text-caption text-ink-muted">You can change this any time on the You screen.</p>
    </BottomSheet>
  );
}

/**
 * For a share button: `afterShare()` once a share went through, and `sheet` to render. The
 * question shows only while it hasn't been answered.
 */
export function useResponseEmailQuestion(): { afterShare: () => void; sheet: ReactNode } {
  const [open, setOpen] = useState(false);
  const afterShare = useCallback(() => {
    responseEmailQuestionDueAction()
      .then((due) => due && setOpen(true))
      .catch(() => {});
  }, []);
  const close = useCallback(() => setOpen(false), []);
  return { afterShare, sheet: open ? <ResponseEmailSheet onDone={close} /> : null };
}
