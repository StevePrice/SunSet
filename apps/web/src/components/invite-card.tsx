"use client";

import { useState } from "react";
import { dismissInviteCardAction, inviteSharedAction } from "@/app/invite/actions";
import { inviteMessage, type InviteSource } from "@/lib/invite-message";
import { ShareIcon } from "@/components/share-icon";

// "Invite a friend" (PRD 6.12d): on the You screen (always there) and once on From your friends,
// the first time a friend reacts (with a × to dismiss). Opens the phone's share menu with a ready
// message the person can edit; without a share menu (most computers) the message is copied.
// No contact lists, reminders or rewards: the person chooses who to send it to.
export function InviteCard({
  heading,
  body,
  link,
  where,
}: {
  heading: string;
  body: string;
  link: string;
  where: InviteSource;
}) {
  const [closed, setClosed] = useState(false);
  const [copied, setCopied] = useState(false);
  const dismissible = where === "card";
  if (closed) return null;

  async function invite() {
    const text = inviteMessage(link);
    if (typeof navigator.share === "function") {
      try {
        // Called straight from the tap, so iOS opens the menu.
        await navigator.share({ text });
      } catch {
        return; // Closed the menu, or the browser refused: nothing was sent.
      }
    } else {
      await navigator.clipboard.writeText(text).catch(() => {});
      setCopied(true);
    }
    await inviteSharedAction(where);
    // Used: the one-time card goes away. It stays on the You screen.
    if (dismissible) setClosed(true);
  }

  function dismiss() {
    setClosed(true);
    void dismissInviteCardAction();
  }

  return (
    <section aria-labelledby={`invite-${where}`} className="flex flex-col gap-2 rounded-ss-lg bg-surface-raised p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 id={`invite-${where}`} className="font-serif text-title-3">
          {heading}
        </h2>
        {dismissible && (
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="-mt-3 -mr-3 inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center text-ink-muted"
          >
            <svg aria-hidden width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        )}
      </div>
      <p>{body}</p>
      <button type="button" onClick={invite} className="inline-flex min-h-12 items-center gap-2 self-start text-label font-bold">
        <ShareIcon />
        <span className="underline">Invite a friend</span>
      </button>
      {copied && (
        <p role="status" className="text-caption text-ink-muted">
          Invite copied. Paste it into a message or email.
        </p>
      )}
    </section>
  );
}
