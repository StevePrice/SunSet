"use client";

import { useState, useTransition } from "react";
import { ReactionChip } from "@/components/reaction-chip";
import { FRIEND_REACTIONS, REACTION_LABELS, type ReactionKind } from "@/lib/reaction-input";
import { toggleSentBackReactionAction } from "@/app/account/sent-to-you/actions";

/** "Let Steve know you loved it" (Build Spec 2.9): the owner's four reactions, peach with a check when on. */
export function SentBackReactions({ id, initial }: { id: string; initial: ReactionKind[] }) {
  const [on, setOn] = useState(initial);
  const [justTapped, setJustTapped] = useState<ReactionKind | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid grid-cols-4 gap-2">
      {FRIEND_REACTIONS.map((kind) => (
        <ReactionChip
          key={kind}
          kind={kind}
          label={REACTION_LABELS[kind]}
          selected={on.includes(kind)}
          animate={justTapped === kind && on.includes(kind)}
          disabled={pending}
          onClick={() => {
            const next = on.includes(kind) ? on.filter((k) => k !== kind) : [...on, kind];
            setJustTapped(on.includes(kind) ? null : kind);
            setOn(next);
            start(async () => {
              const saved = await toggleSentBackReactionAction(id, kind);
              if (saved) setOn(saved);
            });
          }}
        />
      ))}
    </div>
  );
}
