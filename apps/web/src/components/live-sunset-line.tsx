"use client";

import { useEffect, useState } from "react";
import { SunsetIcon } from "@/components/sky-moment";
import { sunsetPlace } from "@/lib/sunset-places";

// "Right now, the sun is setting over [place]." (Homepage Build Spec 2.3). The server picks the
// first place, so the page arrives with it; the browser picks again every minute. A plain text
// change, not announced to screen readers.
export function LiveSunsetLine({ initialPlace }: { initialPlace: string | null }) {
  const [place, setPlace] = useState(initialPlace);
  useEffect(() => {
    const update = () => setPlace(sunsetPlace(new Date())?.name ?? null);
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, []);
  if (!place) return null;
  return (
    <p aria-live="off" className="flex items-start gap-2 text-caption text-ink-muted">
      <span className="mt-0.5">
        <SunsetIcon size={18} />
      </span>
      <span>
        Right now, the sun is setting over <strong className="text-ink">{place}</strong>.
      </span>
    </p>
  );
}
