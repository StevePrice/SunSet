"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/button";
import { recheckChildHoldsAction } from "./actions";

/** "Check held photos again" (#95): shown while photos the first child check held back are left. */
export function RecheckButton({ waiting }: { waiting: number }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-2 rounded-ss-lg bg-surface-raised p-4 text-caption">
      <p>
        {waiting === 1 ? "1 photo was" : `${waiting} photos were`} held back by the old child check, which held photos with nobody in them.
        Check {waiting === 1 ? "it" : "them"} again with today&apos;s rules.
      </p>
      <button
        type="button"
        disabled={pending}
        className={buttonClass("secondary", "self-start")}
        onClick={() =>
          start(async () => {
            const r = await recheckChildHoldsAction();
            setMessage(
              `Checked ${r.tried}: ${r.posted} now on Explore, ${r.lifted} back with their owners to post, ${r.held} still held` +
                `${r.failed ? `, ${r.failed} couldn't be checked` : ""}. ${r.left ? `${r.left} still to check.` : "All done."}`,
            );
          })
        }
      >
        {pending ? "Checking…" : "Check held photos again"}
      </button>
      {message && (
        <p role="status" className="text-ink-muted">
          {message}
        </p>
      )}
    </div>
  );
}
