"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/button";
import { addToJournalAction } from "./add-to-journal-action";

/** Add to my Journal (Phase 4g, decision 2): copies the sunset, then links to it. */
export function AddToJournalButton({ shareId }: { shareId: string }) {
  const [pending, start] = useTransition();
  const [added, setAdded] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  if (added) return <InYourJournal entryId={added} />;
  return (
    <>
      <Button
        type="button"
        disabled={pending}
        className="w-full"
        onClick={() =>
          start(async () => {
            const result = await addToJournalAction(shareId);
            if (result) setAdded(result);
            else setFailed(true);
          })
        }
      >
        {pending ? "Adding…" : "Add to my Journal"}
      </Button>
      {failed && (
        <p role="alert" className="text-ink">
          Couldn&apos;t add it. Try again.
        </p>
      )}
    </>
  );
}

/** After Add to my Journal, and on the link once it's theirs: where the copy is. */
export function InYourJournal({ entryId }: { entryId: string }) {
  return (
    <p role="status" className="flex flex-wrap items-center gap-x-2">
      It&apos;s in your Journal.
      <Link href={`/journal/${entryId}`} className="inline-flex min-h-12 items-center text-label underline">
        See it
      </Link>
    </p>
  );
}
