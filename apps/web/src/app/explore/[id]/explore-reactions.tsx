"use client";

import { useState, useTransition } from "react";
import { ReactionChip } from "@/components/reaction-chip";
import { EXPLORE_REACTIONS, REACTION_LABELS, type ReactionCounts, type ReactionKind } from "@/lib/reaction-input";
import { exploreReactAction } from "../actions";

/**
 * Reactions on Explore (K2): "Tap to let Maria know you saw it", the same four as the Share Page.
 * A tap counts at once ("Got it. Tap again to undo."), with no Send button. Counts only, never who.
 */
export function ExploreReactions({
  postId,
  owner,
  initialCounts,
  initialMine,
}: {
  postId: string;
  owner: string;
  initialCounts: ReactionCounts;
  initialMine: ReactionKind[];
}) {
  const [counts, setCounts] = useState(initialCounts);
  const [mine, setMine] = useState(initialMine);
  const [tapped, setTapped] = useState<ReactionKind | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startPending] = useTransition();

  const tap = (kind: ReactionKind) => {
    const on = !mine.includes(kind);
    // Shown at once; put right (or back) when the server answers.
    setMine((m) => (on ? [...m, kind] : m.filter((k) => k !== kind)));
    setCounts((c) => ({ ...c, [kind]: Math.max(0, c[kind] + (on ? 1 : -1)) }));
    setTapped(kind);
    setFailed(false);
    startPending(async () => {
      const result = await exploreReactAction(postId, kind, on).catch(() => null);
      if (result) {
        setCounts(result.counts);
        setMine(result.mine);
      } else {
        setMine((m) => (on ? m.filter((k) => k !== kind) : [...m, kind]));
        setCounts((c) => ({ ...c, [kind]: Math.max(0, c[kind] + (on ? -1 : 1)) }));
        setFailed(true);
      }
    });
  };

  return (
    <section aria-labelledby="react-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="react-heading" className="font-serif text-title-2">
          Tap to let {owner} know you saw it
        </h2>
        <p className="text-caption text-ink-muted">Choose one or more.</p>
      </div>
      {/* Three on Explore (#99, M8): no Sending hugs, as people may not know each other. */}
      <div className="grid grid-cols-3 gap-2">
        {EXPLORE_REACTIONS.map((kind) => (
          <ReactionChip
            key={kind}
            kind={kind}
            label={REACTION_LABELS[kind]}
            count={counts[kind]}
            selected={mine.includes(kind)}
            animate={tapped === kind && mine.includes(kind)}
            disabled={pending}
            onClick={() => tap(kind)}
          />
        ))}
      </div>
      <p aria-live="polite" className="min-h-6">
        {failed ? "Couldn't reach Sunset Soul. Check your connection and try again." : tapped && mine.length > 0 ? "Got it. Tap again to undo." : ""}
      </p>
    </section>
  );
}
