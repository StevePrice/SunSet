"use client";

import { useState } from "react";
import { deleteSentBackAction } from "@/app/account/sent-to-you/actions";
import { ConfirmSheet } from "@/components/confirm-sheet";

/** Delete Steve's sunset (Build Spec 2.9), after "Are you sure?". */
export function SentBackDelete({ id, name, back }: { id: string; name: string; back: string }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="inline-flex min-h-12 items-center self-start text-label text-ink-muted underline"
      >
        Delete {name}&apos;s sunset
      </button>
      {asking && (
        <ConfirmSheet
          title={`Delete ${name}'s sunset?`}
          confirmLabel="Delete sunset"
          pendingLabel="Deleting…"
          cancelLabel="Keep it"
          onConfirm={() => deleteSentBackAction(id, back)}
          onClose={() => setAsking(false)}
          onDone={() => {}}
        >
          <p>The photo and anything {name} wrote will be deleted from Sent to you.</p>
          <p>This can&apos;t be undone.</p>
        </ConfirmSheet>
      )}
    </>
  );
}
