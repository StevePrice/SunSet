"use client";

import { useState, useTransition } from "react";
import { exploreReactAction } from "@/app/explore/actions";
import { REACTION_EMOJI } from "@/components/reaction-icons";
import { EXPLORE_REACTIONS, REACTION_LABELS, type ExploreReaction, type ReactionCounts, type ReactionKind } from "@/lib/reaction-input";

// The reactions under each photo in the Explore list (#99, M7): small emoji with no boxes, so the
// photo and story come first. One tap counts at once and another takes it back; more than one is
// fine. The word shows only on the ones you tapped, and a number only once someone has. On your
// own sunset, just the counts. Each tap area is at least 48px, though the emoji look small.

export function ExploreReactionRow({
  postId,
  initialCounts,
  initialMine,
  own,
}: {
  postId: string;
  initialCounts: ReactionCounts;
  initialMine: ReactionKind[];
  own: boolean;
}) {
  const [counts, setCounts] = useState(initialCounts);
  const [mine, setMine] = useState(initialMine);
  const [failed, setFailed] = useState(false);
  const [, start] = useTransition();

  if (own) {
    const given = EXPLORE_REACTIONS.filter((k) => counts[k] > 0);
    return (
      <p className="flex min-h-12 items-center gap-4 text-label" aria-label={given.length ? given.map((k) => `${REACTION_LABELS[k]} ${counts[k]}`).join(", ") : "No reactions yet"}>
        {EXPLORE_REACTIONS.map((kind) => (
          <span key={kind} aria-hidden className="inline-flex items-center gap-1">
            <span style={{ fontSize: 20, lineHeight: 1 }}>{REACTION_EMOJI[kind]}</span>
            {counts[kind] > 0 && <span className="tabular-nums">{counts[kind]}</span>}
          </span>
        ))}
      </p>
    );
  }

  const tap = (kind: ExploreReaction) => {
    const on = !mine.includes(kind);
    setFailed(false);
    setMine((m) => (on ? [...m, kind] : m.filter((k) => k !== kind)));
    setCounts((c) => ({ ...c, [kind]: Math.max(0, c[kind] + (on ? 1 : -1)) }));
    start(async () => {
      const result = await exploreReactAction(postId, kind, on).catch(() => null);
      if (result) {
        setCounts(result.counts);
        setMine(result.mine);
      } else {
        // Put it back as it was.
        setMine((m) => (on ? m.filter((k) => k !== kind) : [...m, kind]));
        setCounts((c) => ({ ...c, [kind]: Math.max(0, c[kind] + (on ? -1 : 1)) }));
        setFailed(true);
      }
    });
  };

  return (
    <div className="flex flex-col">
      <div role="group" aria-label="Reactions" className="flex flex-wrap items-center gap-x-1.5">
        {EXPLORE_REACTIONS.map((kind) => {
          const selected = mine.includes(kind);
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={selected}
              aria-label={`${REACTION_LABELS[kind]}${counts[kind] ? `, ${counts[kind]}` : ""}`}
              onClick={() => tap(kind)}
              className="inline-flex min-h-12 min-w-12 items-center justify-start"
            >
              <span
                className={`inline-flex items-center gap-1 rounded-ss-pill text-label ${
                  selected ? "bg-reaction-selected px-2 py-1 font-bold text-on-reaction" : ""
                }`}
              >
                <span aria-hidden style={{ fontSize: 20, lineHeight: 1 }} className={selected ? "ss-anim-pop" : undefined}>
                  {REACTION_EMOJI[kind]}
                </span>
                {selected && (
                  <span aria-hidden className="text-caption font-bold">
                    {REACTION_LABELS[kind]}
                  </span>
                )}
                {counts[kind] > 0 && (
                  <span aria-hidden className="tabular-nums">
                    {counts[kind]}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {failed && (
        <p role="alert" className="text-caption text-ink-muted">
          Couldn&apos;t reach Sunset Soul. Check your connection and try again.
        </p>
      )}
    </div>
  );
}
