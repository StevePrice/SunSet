"use client";

import { useState } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { deleteAdditionAction, deleteReactionAction, deleteReactionNoteAction } from "../../actions";

/** Deletes one reaction, note, or addition to the story (4f-4), after "Are you sure?". */
export function RemoveButton({
  entryId,
  target,
  label,
}: {
  entryId: string;
  target: { reactionId: string } | { noteId: string } | { additionId: string };
  /** "Remove Maria's reaction", and so on: the button's name and the sheet's title. */
  label: string;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button type="button" aria-label={label} className="min-h-12 px-2 text-label text-ink-muted underline" onClick={() => setAsking(true)}>
        Remove
      </button>
      {asking && (
        <ConfirmSheet
          title={`${label}?`}
          confirmLabel="Remove"
          pendingLabel="Removing…"
          cancelLabel="Keep it"
          onConfirm={() =>
            "reactionId" in target
              ? deleteReactionAction(entryId, target.reactionId)
              : "noteId" in target
                ? deleteReactionNoteAction(entryId, target.noteId)
                : deleteAdditionAction(entryId, target.additionId)
          }
          onClose={() => setAsking(false)}
        >
          <p>This can&apos;t be undone.</p>
        </ConfirmSheet>
      )}
    </>
  );
}
