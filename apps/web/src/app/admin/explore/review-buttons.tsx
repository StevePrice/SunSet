"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { hidePostAction, keepPostAction } from "./actions";

/** Keep (or, for a held photo, Put on Explore) and Hide. */
export function ReviewButtons({ postId, held }: { postId: string; held: boolean }) {
  const [pending, startPending] = useTransition();
  const [asking, setAsking] = useState(false);
  return (
    <div className="flex flex-col gap-2 self-center">
      <Button disabled={pending} onClick={() => startPending(() => keepPostAction(postId, held))}>
        {held ? "Put on Explore" : "Keep"}
      </Button>
      <Button disabled={pending} onClick={() => setAsking(true)}>
        Hide
      </Button>
      {asking && (
        <ConfirmSheet
          title="Take this sunset off Explore?"
          icon={false}
          confirmLabel="Hide it"
          pendingLabel="Hiding…"
          cancelLabel="Keep it"
          onConfirm={() => hidePostAction(postId)}
          onClose={() => setAsking(false)}
        >
          <p>It comes off Explore for good. The owner won&apos;t be able to post it again.</p>
        </ConfirmSheet>
      )}
    </div>
  );
}
