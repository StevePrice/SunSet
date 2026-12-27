"use client";

import { useTransition } from "react";
import { Button } from "@/components/button";
import { hidePostAction, keepPostAction } from "./actions";

/** Keep (or, for a held photo, Put on Explore) and Hide. */
export function ReviewButtons({ postId, held }: { postId: string; held: boolean }) {
  const [pending, startPending] = useTransition();
  return (
    <div className="flex flex-col gap-2 self-center">
      <Button disabled={pending} onClick={() => startPending(() => keepPostAction(postId, held))}>
        {held ? "Put on Explore" : "Keep"}
      </Button>
      <Button
        disabled={pending}
        onClick={() => {
          if (confirm("Take this sunset off Explore for good? The owner won't be able to post it again.")) startPending(() => hidePostAction(postId));
        }}
      >
        Hide
      </Button>
    </div>
  );
}
