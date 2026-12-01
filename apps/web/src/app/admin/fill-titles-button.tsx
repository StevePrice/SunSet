"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/button";
import { checkMomentsAction, fillTitlesAction } from "./actions";

/** Fills in AI titles for sunsets without one, a batch per click (Build Spec 2.6). */
export function FillTitlesButton() {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-3 text-caption">
      {message && <span className="text-ink-muted">{message}</span>}
      <button
        type="button"
        disabled={pending}
        className={buttonClass("secondary")}
        onClick={() =>
          start(async () => {
            const { filled, tried, left } = await fillTitlesAction();
            setMessage(
              tried === 0
                ? "Every sunset has a title."
                : `Suggested ${filled} of ${tried} titles. ${left ? `${left} still untitled.` : "All done."}`,
            );
          })
        }
      >
        {pending ? "Suggesting titles…" : "Fill in missing titles"}
      </button>
    </div>
  );
}

/** Rarity levels: runs the moment check on sunsets saved before levels, a batch per click. */
export function CheckMomentsButton() {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-3 text-caption">
      {message && <span className="text-ink-muted">{message}</span>}
      <button
        type="button"
        disabled={pending}
        className={buttonClass("secondary")}
        onClick={() =>
          start(async () => {
            const { lifted, tried, left } = await checkMomentsAction();
            setMessage(
              tried === 0
                ? "Every story has been checked."
                : `Checked ${tried}; ${lifted} moved up for a moment. ${left ? `${left} still to check.` : "All done."}`,
            );
          })
        }
      >
        {pending ? "Checking stories…" : "Check moments in old stories"}
      </button>
    </div>
  );
}
