"use client";

// Rarity levels on Entry Detail (Rarity Levels PRD 4.1; H1–H6c, H9, H9b):
// - LevelCard, under the title and date (where the Wow line was): the reveal once per level rise,
//   then at rest the tappable badge (Special and up), the Sky and Moment lines, "Was this a special
//   moment?" and, on a person's first sunsets, the quiet "How levels work" link;
// - ScoreDetails, near the bottom: the mark on the row; opened, the level, how it was worked out, the
//   four parts with their numbers, and Remove this moment, Undo or "It was once in a lifetime".
import { finalLevel, LEVEL_NAMES, type Level } from "@sunset/scoring";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { LevelBadge, RaysMark } from "@/components/level-mark";
import { HowLevelsSheet, OnceSheet } from "@/components/level-sheets";
import { ScoreBreakdown, useScore } from "@/components/score-card";
import type { EntryLevel } from "@/lib/levels";
import type { EntryScore } from "@/lib/scores";
import {
  callOnceAction,
  levelEventAction,
  levelSeenAction,
  removeMomentAction,
  syncLevelSeenAction,
  undoOnceAction,
  type HowLevelsFrom,
} from "./level-actions";
import { MomentSheet } from "./moment-sheet";

const SCORE_DETAILS_ID = "score-details";
const link = "inline-flex min-h-12 items-center self-start text-label font-bold underline disabled:opacity-50";

/** The finished score and level, or null while scoring or when there's no level. */
function useLevel(): { score: EntryScore; levels: EntryLevel & { level: Level; skyLevel: Level } } | null {
  const { score } = useScore();
  if (score.status !== "done" || !score.levels || score.levels.level == null || score.levels.skyLevel == null) return null;
  return { score: score as EntryScore, levels: score.levels as EntryLevel & { level: Level; skyLevel: Level } };
}

function openScoreDetails() {
  const details = document.getElementById(SCORE_DETAILS_ID) as HTMLDetailsElement | null;
  if (!details) return;
  details.open = true;
  details.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

/** The tappable badge: a small down arrow inside, at least 48pt tall; opens Score details. */
function BadgeButton({ level, animate, large }: { level: Level; animate: boolean; large: boolean }) {
  return (
    <button
      type="button"
      onClick={openScoreDetails}
      aria-label={`${LEVEL_NAMES[level]}. Open Score details`}
      className={`inline-flex min-h-12 items-center rounded-ss-pill ${animate ? "ss-level-fade" : ""}`}
    >
      <span className="inline-flex items-center gap-2 rounded-ss-pill bg-score pr-4 text-on-score">
        <LevelBadge level={level} size={large ? "lg" : "md"} animate={animate && level >= 2} className="pr-1" />
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </button>
  );
}

function Lines({ levels, sky, fade }: { levels: EntryLevel; sky: string | null; fade: boolean }) {
  return (
    <>
      {sky && (
        <p className={`text-caption text-ink-muted ${fade ? "ss-level-fade" : ""}`}>
          <strong className="text-ink">Sky:</strong> {sky}
        </p>
      )}
      {levels.momentReason && (
        <p className="text-caption text-ink-muted">
          <strong className="text-ink">Moment:</strong> {levels.momentReason}
        </p>
      )}
    </>
  );
}

export function LevelCard({ onceLine, voice, quietLink }: { onceLine: string; voice: boolean; quietLink: boolean }) {
  const { entryId, score, scoring } = useScore();
  const found = useLevel();
  const [first, setFirst] = useState(false);
  const [momentOpen, setMomentOpen] = useState(false);
  const [howFrom, setHowFrom] = useState<HowLevelsFrom | null>(null);
  const claimed = useRef(false);
  const level = found?.levels.level ?? null;
  const seen = found?.levels.levelSeen ?? null;
  const lifted = Boolean(found && found.levels.moment && !found.levels.called && level !== found.levels.skyLevel);

  // The reveal plays once per level rise: the first score, a moment found or added, called Once in
  // a Lifetime. It stays for this viewing (the level seen here is the one the page loaded with). A
  // level that went down is remembered quietly.
  const reveal = level != null && (seen == null || level > seen);
  useEffect(() => {
    if (level == null || claimed.current) return;
    if (seen == null || level > seen) {
      claimed.current = true;
      void levelSeenAction(entryId, lifted).then((r) => r.first && setFirst(true));
    } else if (level < seen) {
      claimed.current = true;
      void syncLevelSeenAction(entryId);
    }
  }, [entryId, level, seen, lifted]);

  const showQuiet = quietLink && level != null && level < 1;
  useEffect(() => {
    if (showQuiet) void levelEventAction(entryId, { event: "how_levels_link_shown" });
  }, [entryId, showQuiet]);

  function openHow(from: HowLevelsFrom) {
    setHowFrom(from);
    void levelEventAction(entryId, { event: "how_levels_tapped", where: from });
  }

  function openMoment() {
    setMomentOpen(true);
    void levelEventAction(entryId, { event: "special_moment_link_tapped" });
  }

  if (scoring) {
    return (
      <p className="animate-pulse text-caption text-ink-muted" aria-live="polite">
        Scoring…
      </p>
    );
  }
  if (!found) {
    // Scored before levels, or not a sunset: the reason line alone, as before.
    return score.status === "done" && score.wowReason ? <p className="text-caption text-ink-muted">{score.wowReason}</p> : null;
  }

  const { levels, score: done } = found;
  const L = levels.level;
  const name = LEVEL_NAMES[L];
  const sheets: ReactNode = (
    <>
      {momentOpen && <MomentSheet entryId={entryId} onceLine={onceLine} voice={voice} onClose={() => setMomentOpen(false)} />}
      {howFrom && <HowLevelsSheet onClose={() => setHowFrom(null)} />}
    </>
  );
  const momentLink = !levels.moment && (
    <button type="button" onClick={openMoment} className={link}>
      Was this a special moment?
    </button>
  );
  const quiet = showQuiet && (
    <button type="button" onClick={() => openHow("quiet_link")} className="inline-flex min-h-12 items-center gap-2 self-start text-caption text-ink-muted underline">
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </svg>
      How levels work
    </button>
  );

  // The reveal, Special and up: a card with the badge; Everyday has no reveal, the Sky line fades in.
  if (reveal && L >= 1) {
    return (
      <div className="flex flex-col gap-3" aria-live="polite">
        <div
          className={`my-2 flex flex-col items-center gap-3 rounded-ss-lg bg-surface-raised px-5 py-6 text-center ${L === 3 ? "ss-level-glow" : ""}`}
        >
          {lifted && levels.momentLabel && (
            <p className="ss-level-fade text-caption text-ink-muted">
              {LEVEL_NAMES[levels.skyLevel]} sky + {levels.momentLabel}
            </p>
          )}
          <BadgeButton level={L} animate large={L === 3} />
          {levels.called && <p className="text-caption text-ink-muted">You called it</p>}
          {L === 3 && <p className="ss-level-fade font-serif text-title-3 italic">The kind of sunset you&apos;ll remember.</p>}
          {first && (
            <>
              <p className="text-label font-bold">Your first {name} sunset</p>
              <button type="button" onClick={() => openHow("first_level")} className="inline-flex min-h-12 items-center text-label underline">
                How levels work
              </button>
            </>
          )}
        </div>
        <Lines levels={levels} sky={done.wowReason} fade={false} />
        {momentLink}
        {sheets}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 pt-2">
      {L >= 1 && (
        <div className="flex flex-col items-start gap-1">
          <BadgeButton level={L} animate={false} large={false} />
          {levels.called && <p className="text-caption text-ink-muted">You called it</p>}
        </div>
      )}
      <Lines levels={levels} sky={done.wowReason} fade={reveal} />
      {momentLink}
      {quiet}
      {sheets}
    </div>
  );
}

/** "Score details": closed by default, with the mark (or "Scoring…") on the row. Owner only. */
export function ScoreDetails({ onceLine }: { onceLine: string }) {
  const { entryId, score, scoring, requesting, rescore } = useScore();
  const found = useLevel();
  const router = useRouter();
  const [busy, startBusy] = useTransition();
  const [onceOpen, setOnceOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);

  function act(action: (id: string) => Promise<void>) {
    startBusy(async () => {
      await action(entryId);
      setOnceOpen(false);
      router.refresh();
    });
  }

  const retry = (label: string) => (
    <button type="button" disabled={requesting} onClick={rescore} className="mt-2 text-caption underline disabled:opacity-50">
      {label}
    </button>
  );

  let body: ReactNode;
  if (scoring) body = <p>Scoring your sunset…</p>;
  else if (found) {
    const { levels } = found;
    const L = levels.level;
    const worked = finalLevel(levels.skyLevel, levels.moment, false);
    body = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-start gap-1">
          {L === 0 ? (
            <>
              <p className="text-title-3 font-bold">Everyday</p>
              <p className="text-caption text-ink-muted">Most sunsets are. Every one is worth keeping.</p>
            </>
          ) : (
            <>
              <LevelBadge level={L} />
              <p className="text-caption text-ink-muted">{levels.called ? "You called it. Only you see this." : "Only you see this."}</p>
            </>
          )}
        </div>
        <dl className="flex flex-col gap-1">
          <div>
            <dt className="inline font-bold">Sky: </dt>
            <dd className="inline">
              {LEVEL_NAMES[levels.skyLevel]}
              {levels.skyAverage != null && ` (average ${levels.skyAverage.toFixed(1)})`}
            </dd>
          </div>
          <div>
            <dt className="inline font-bold">Moment: </dt>
            <dd className="inline">
              {levels.momentReason ?? "none found"}
              {levels.momentSource === "person" && " (you added it)"}
            </dd>
          </div>
          {levels.called ? (
            <div>
              <dt className="inline font-bold">The app worked out: </dt>
              <dd className="inline">{LEVEL_NAMES[worked]}</dd>
            </div>
          ) : (
            levels.moment &&
            worked > levels.skyLevel && (
              <div>
                <dt className="inline font-bold">Moved up: </dt>
                <dd className="inline">one level, for the moment</dd>
              </div>
            )
          )}
        </dl>
        <ScoreBreakdown score={found.score} />
        <div className="flex flex-col">
          {levels.called && (
            <button type="button" disabled={busy} onClick={() => act(undoOnceAction)} className={link}>
              Undo, go back to {LEVEL_NAMES[worked]}
            </button>
          )}
          {levels.momentSource === "person" && (
            <button type="button" disabled={busy} onClick={() => act(removeMomentAction)} className={link}>
              Remove this moment
            </button>
          )}
          {levels.momentSource === "ai" && !levels.called && L < 3 && (
            <button
              type="button"
              onClick={() => {
                setOnceOpen(true);
                void levelEventAction(entryId, { event: "once_checked", where: "score_details" });
              }}
              className={link}
            >
              It was once in a lifetime
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setHowOpen(true);
              void levelEventAction(entryId, { event: "how_levels_tapped", where: "score_details" });
            }}
            className={link}
          >
            How levels work
          </button>
        </div>
      </div>
    );
  } else if (score.status === "done") body = <ScoreBreakdown score={score as EntryScore} />;
  else if (score.status === "limited")
    body = (
      <>
        <p>You&apos;ve reached today&apos;s scoring limit. Try again tomorrow.</p>
        {retry("Try again")}
      </>
    );
  else if (score.status === "not_sunset") body = <p>This doesn&apos;t look like a sunset, so it wasn&apos;t scored.</p>;
  else
    body = (
      <>
        <p>{score.status === "none" ? "This sunset hasn't been scored yet." : "We couldn't score this one."}</p>
        {retry(score.status === "none" ? "Score it" : "Try again")}
      </>
    );

  const L = found?.levels.level ?? 0;
  return (
    <>
      <details
        id={SCORE_DETAILS_ID}
        className="group scroll-mt-4 rounded-ss-lg bg-surface-raised"
        onToggle={(e) => {
          if ((e.currentTarget as HTMLDetailsElement).open) void levelEventAction(entryId, { event: "score_details_opened" });
        }}
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
          <span className="text-label font-bold">Score details</span>
          <span className="flex items-center gap-3">
            {scoring ? (
              <span className="animate-pulse text-caption text-ink-muted">Scoring…</span>
            ) : (
              L >= 1 && (
                <span className="inline-flex h-8 w-11 items-center justify-center rounded-ss-sm bg-score text-on-score" role="img" aria-label={LEVEL_NAMES[L as Level]}>
                  <RaysMark level={L as Level} size={26} />
                </span>
              )
            )}
            <span aria-hidden className="text-ink-muted transition-transform group-open:rotate-90">
              ›
            </span>
          </span>
        </summary>
        <div className="px-5 pb-5" aria-live="polite">
          {body}
        </div>
      </details>
      {onceOpen && <OnceSheet line={onceLine} busy={busy} onYes={() => act(callOnceAction)} onClose={() => setOnceOpen(false)} />}
      {howOpen && <HowLevelsSheet onClose={() => setHowOpen(false)} />}
    </>
  );
}
