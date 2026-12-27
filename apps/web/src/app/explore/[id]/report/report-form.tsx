"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BackLink } from "@/components/app-nav";
import { Button, ButtonLink } from "@/components/button";
import { ChoiceCards } from "@/components/choice-cards";
import { noticeClass } from "@/components/styles";
import type { ReportReason } from "@/lib/explore";
import { blockAction, reportAction } from "../../actions";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "child", label: "It shows a child" },
  { value: "unkind", label: "It's unkind or upsetting" },
  { value: "not_sunset", label: "It isn't a sunset or sunrise" },
  { value: "not_theirs", label: "It's someone else's photo" },
  { value: "other", label: "Something else" },
];

/** K14: "What's wrong with this sunset?", nothing chosen to start; then K15: thank you. */
export function ReportForm({ postId, owner }: { postId: string; owner: string }) {
  const router = useRouter();
  const [reason, setReason] = useState<ReportReason | "">("");
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startPending] = useTransition();

  if (sent) {
    return (
      <div className="flex flex-col gap-6 pt-10">
        <span aria-hidden className="inline-flex size-16 items-center justify-center rounded-full bg-reaction-selected text-on-reaction">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
        <h1 className="font-serif text-title-1">Thank you for letting us know</h1>
        <p>We&apos;ll take a look within a day. You won&apos;t see this sunset on Explore anymore.</p>
        <div className="flex flex-col gap-3">
          <ButtonLink href="/explore" variant="action" className="w-full">
            Back to Explore
          </ButtonLink>
          <Button
            className="w-full"
            disabled={pending}
            onClick={() =>
              startPending(async () => {
                if (await blockAction(postId, "after_report").catch(() => false)) router.push("/explore?blocked=1");
              })
            }
          >
            Block {owner} too
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/explore/${postId}`} label="Cancel" />
      <h1 className="font-serif text-title-1">What&apos;s wrong with this sunset?</h1>
      <ChoiceCards<ReportReason | "">
        name="reason"
        heading="What's wrong with this sunset?"
        hideHeading
        value={reason}
        onChange={setReason}
        choices={REASONS.map((r) => ({ ...r, detail: null }))}
      />
      {failed && (
        <p role="status" className={noticeClass}>
          Couldn&apos;t send the report. Check your connection and try again.
        </p>
      )}
      <Button
        variant="action"
        className="w-full"
        disabled={!reason || pending}
        onClick={() =>
          startPending(async () => {
            const ok = reason ? await reportAction(postId, reason).catch(() => false) : false;
            setFailed(!ok);
            setSent(ok);
          })
        }
      >
        {pending ? "Sending…" : "Send report"}
      </Button>
      <p className="text-center text-caption text-ink-muted">{owner} won&apos;t know who reported it.</p>
    </div>
  );
}
