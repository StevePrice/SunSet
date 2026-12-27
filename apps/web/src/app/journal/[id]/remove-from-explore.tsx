"use client";

import { useTransition } from "react";
import { removeFromExploreAction } from "./post/actions";

/** Remove from Explore (K5). The sunset stays in the Journal; it can be posted again later. */
export function RemoveFromExplore({ entryId }: { entryId: string }) {
  const [pending, startPending] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startPending(() => removeFromExploreAction(entryId))}
      className="inline-flex min-h-12 items-center self-start text-label font-bold underline disabled:opacity-50"
    >
      {pending ? "Removing…" : "Remove from Explore"}
    </button>
  );
}
