"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/button";
import { blockAction } from "../actions";

const chevron = (
  <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

function Row({ title, hint, onClick, disabled }: { title: string; hint: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-16 w-full items-center gap-4 rounded-ss-lg bg-surface px-5 py-4 text-left disabled:opacity-50"
    >
      <span className="flex flex-1 flex-col gap-1">
        <span className="text-label font-bold">{title}</span>
        <span className="text-caption text-ink-muted">{hint}</span>
      </span>
      {chevron}
    </button>
  );
}

/** The three dots on a sunset on Explore (K13): "Is something wrong?", Report or Block. */
export function PostMenu({ postId, owner }: { postId: string; owner: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startPending] = useTransition();
  return (
    <>
      <button
        type="button"
        aria-label="Is something wrong?"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="-mr-2 inline-flex size-12 items-center justify-center text-ink"
      >
        <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open && (
        <BottomSheet labelledBy="something-wrong">
          <h2 id="something-wrong" className="font-serif text-title-2">
            Is something wrong?
          </h2>
          <Row title="Report this sunset" hint="We'll take a look within a day." onClick={() => router.push(`/explore/${postId}/report`)} />
          <Row
            title={`Block ${owner}`}
            hint={`You won't see each other's sunsets on Explore. ${owner} won't be told.`}
            disabled={pending}
            onClick={() =>
              startPending(async () => {
                if (await blockAction(postId, "menu").catch(() => false)) router.push("/explore?blocked=1");
              })
            }
          />
          <Button className="w-full" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </BottomSheet>
      )}
    </>
  );
}
