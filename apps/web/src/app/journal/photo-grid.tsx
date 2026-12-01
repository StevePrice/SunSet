"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { LevelDot } from "@/components/level-mark";
import { PhotoCard } from "@/components/photo-card";
import { groupByMonth } from "@/lib/journal-view";
import type { Level } from "@sunset/scoring";

export type GridPhoto = { id: string; takenAt: string; timeZone: string | null; alt: string; level?: Level | null };

const noSubscribe = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

// The Photos view: square photos two to a row (never three), 8pt apart with 10pt corners,
// under month headings, and nothing drawn on them except the small round level mark in the
// bottom-left corner of Special-and-up photos (the one exception, rarity levels). Months are worked out in the
// viewer's time zone, like the dates shown elsewhere (LocalDate). The server and hydration render
// use UTC, then the browser's time zone takes over, so there's no hydration mismatch.
export function PhotoGrid({ photos }: { photos: GridPhoto[] }) {
  const timeZone = useSyncExternalStore(noSubscribe, browserTimeZone, () => "UTC");
  return (
    <div className="flex flex-col gap-6">
      {groupByMonth(photos, timeZone).map((month) => (
        <section key={month.key} className="flex flex-col gap-3" aria-labelledby={`month-${month.key}`}>
          <h2 id={`month-${month.key}`} className="font-sans text-caption font-bold tracking-widest text-ink-muted uppercase">
            {month.label}
          </h2>
          <ul className="grid grid-cols-2 gap-2">
            {month.items.map((photo) => (
              <li key={photo.id}>
                <Link href={`/journal/${photo.id}`} className="relative block hover:opacity-90">
                  <PhotoCard
                    src={`/api/photos/${photo.id}/thumb`}
                    alt={photo.alt}
                    square
                    corners="sm"
                    loading="lazy"
                  />
                  {photo.level != null && <LevelDot level={photo.level} />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
