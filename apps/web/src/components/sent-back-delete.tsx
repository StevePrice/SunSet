"use client";

import { useTransition } from "react";
import { deleteSentBackAction } from "@/app/account/sent-to-you/actions";

/** Delete Steve's sunset (Build Spec 2.9), after a confirm. */
export function SentBackDelete({ id, name, back }: { id: string; name: string; back: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Delete ${name}'s sunset? This can't be undone.`)) return;
        start(() => deleteSentBackAction(id, back));
      }}
      className="inline-flex min-h-12 items-center self-start text-label text-ink-muted underline disabled:opacity-50"
    >
      Delete {name}&apos;s sunset
    </button>
  );
}
