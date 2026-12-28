"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/button";
import { noticeClass } from "@/components/styles";
import { turnOffFriendEmailsAction, turnOffResponseEmailsAction } from "./actions";

/** One tap to turn them off. A button, not the link itself, so email apps checking links can't. */
export function TurnOffForm({ userId, signature, kind = "responses" }: { userId: string; signature: string; kind?: "responses" | "friends" }) {
  const [state, setState] = useState<"ready" | "done" | "failed">("ready");
  const [pending, startPending] = useTransition();
  if (state === "done") {
    return (
      <p role="status">
        Done. You won&apos;t get these emails any more. You can turn them back on from the You screen in{" "}
        <Link href="/account" className="underline">
          your account
        </Link>
        .
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p>
        {kind === "friends"
          ? "You'll still see it in your Journal when a friend starts a Journal with your sunsets or sends you one."
          : "You'll still see what family and friends send in your Journal."}
      </p>
      <Button
        variant="action"
        className="w-full"
        disabled={pending}
        onClick={() => startPending(async () => setState((await (kind === "friends" ? turnOffFriendEmailsAction : turnOffResponseEmailsAction)(userId, signature)).ok ? "done" : "failed"))}
      >
        Turn off these emails
      </Button>
      {state === "failed" && (
        <p role="alert" className={noticeClass}>
          This link doesn&apos;t work. You can turn the emails off from the You screen in your account.
        </p>
      )}
    </div>
  );
}
