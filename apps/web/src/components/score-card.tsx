"use client";

// The score on Entry Detail. The photo and story lead; since rarity levels (Rarity Levels PRD) the
// level card sits under the title and date, and Score details near the bottom keeps the numbers.
// Both share one score state from ScoreProvider, so they poll and rescore together; the pieces are
// in app/journal/[id]/level-card.tsx. Admins see ScoreBreakdown with the number badge.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ScoreBadge } from "@/components/score-badge";
import type { EntryLevel } from "@/lib/levels";
import type { EntryScore, ScoreStatus } from "@/lib/scores";

export type ScoreState = (EntryScore | { status: "none" }) & { levels?: EntryLevel | null };

export const LABELS = { palette: "Palette", reach: "Reach", setting: "Setting", wow: "Wow Factor" } as const;
export const SETTINGS: Record<string, string> = {
  mountains: "Mountains",
  ocean: "Ocean",
  lake_or_river: "Lake or river",
  skyline: "Skyline",
  trees: "Trees",
  open_horizon: "Open horizon",
  other: "Other",
};
const WAITING: (ScoreStatus | "none")[] = ["pending"];
const POLL_MS = 1500;
const GIVE_UP_MS = 90_000;

type ScoreContextValue = { entryId: string; score: ScoreState; scoring: boolean; requesting: boolean; rescore: () => void };
const ScoreContext = createContext<ScoreContextValue | null>(null);

export function useScore(): ScoreContextValue {
  const value = useContext(ScoreContext);
  if (!value) throw new Error("The level card and Score details must sit inside a ScoreProvider.");
  return value;
}

export function ScoreProvider({ entryId, initial, children }: { entryId: string; initial: ScoreState; children: ReactNode }) {
  const [score, setScore] = useState<ScoreState>(initial);
  const [timedOut, setTimedOut] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (!WAITING.includes(score.status)) return;
    const started = Date.now();
    const timer = setInterval(async () => {
      if (Date.now() - started > GIVE_UP_MS) {
        clearInterval(timer);
        setTimedOut(true);
        return;
      }
      const response = await fetch(`/api/entries/${entryId}/score`, { cache: "no-store" }).catch(() => null);
      if (response?.ok) setScore((await response.json()) as ScoreState);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [entryId, score.status]);

  async function rescore() {
    setRequesting(true);
    setTimedOut(false);
    const response = await fetch(`/api/entries/${entryId}/score`, { method: "POST" }).catch(() => null);
    const status = response?.ok ? ((await response.json()) as { status: ScoreStatus }).status : "failed";
    setScore({ ...score, status } as ScoreState);
    setRequesting(false);
  }

  const scoring = score.status === "pending" && !timedOut;
  return <ScoreContext.Provider value={{ entryId, score, scoring, requesting, rescore }}>{children}</ScoreContext.Provider>;
}

/**
 * A finished score: the four parts and what the AI saw. On Entry Detail it sits under the level in
 * Score details; admins see it with the number badge, about someone else's photo.
 */
export function ScoreBreakdown({ score, forAdmin = false }: { score: EntryScore; forAdmin?: boolean }) {
  return (
    <section className="flex flex-col gap-4" aria-label="Sunset score">
      {/* The owner sees the level above this (level-card.tsx); numbers stay here, for the curious. */}
      {forAdmin && score.displayScore != null && (
        <div className="flex">
          <ScoreBadge score={score.displayScore} size="lg" />
        </div>
      )}
      <dl className="flex flex-col gap-2">
        {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((key) => (
          <div key={key} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3">
            <dt className="text-caption">{LABELS[key]}</dt>
            <dd className="h-2 overflow-hidden rounded-ss-pill bg-surface">
              <div className="h-full rounded-ss-pill bg-score" style={{ width: `${(score[key] ?? 0) * 10}%` }} />
            </dd>
            <dd className="text-right text-caption tabular-nums">{score[key]}</dd>
          </div>
        ))}
      </dl>
      {score.settingType && (
        <p className="text-caption">
          <strong>{SETTINGS[score.settingType] ?? score.settingType}.</strong> {score.settingReason}
        </p>
      )}
      {forAdmin && score.wowReason && (
        <p className="text-caption">
          <strong>Wow:</strong> {score.wowReason}
        </p>
      )}
      {forAdmin ? (
        <p className="text-caption text-ink-muted">
          Palette and Reach are measured from the photo&apos;s colors. Setting and Wow Factor are judged by AI.
        </p>
      ) : (
        <p className="text-caption text-ink-muted">
          The sky level comes from the average of these four parts. A meaningful moment moves it up one level.
        </p>
      )}
    </section>
  );
}
