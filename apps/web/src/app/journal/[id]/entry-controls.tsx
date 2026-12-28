"use client";

import { useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { deleteEntryAction } from "../actions";

export function DeleteEntryButton({ id, label = "Delete this sunset" }: { id: string; label?: string }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        type="button"
        className="inline-flex min-h-12 items-center self-start text-label text-ink-muted underline"
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
      {asking && (
        <ConfirmSheet
          title="Delete this sunset?"
          confirmLabel="Delete sunset"
          pendingLabel="Deleting…"
          cancelLabel="Keep it"
          onConfirm={() => deleteEntryAction(id)}
          onClose={() => setAsking(false)}
          // The action goes to the Journal; keep the sheet up until it does.
          onDone={() => {}}
        >
          <p>The photo, its story and any recording will be deleted from your Journal. If you shared it, the link will stop working.</p>
          <p>This can&apos;t be undone.</p>
        </ConfirmSheet>
      )}
    </>
  );
}
