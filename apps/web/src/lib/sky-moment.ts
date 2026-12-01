// Sunrise or Sunset (MVP PRD 6.11a). Every entry has one label, worked out from the photo's time and
// place, never from the picture (AI can't reliably tell them apart by looking). The person can
// always change it, and their choice wins. No database code here: New sunset uses it in the browser
// to show the switch before saving, and the server works it out the same way when saving.
import type { Location } from "@/lib/entry-input";

export type SkyMoment = "sunset" | "sunrise";
/** Where the label came from: the photo's time, the person's choice, or no time to go on. */
export type SkyMomentSource = "time" | "person" | "default";

export function isSkyMoment(value: unknown): value is SkyMoment {
  return value === "sunset" || value === "sunrise";
}

/**
 * Local apparent solar time at a longitude, in hours (0 to 24): 12 is solar noon, when the sun is
 * highest. The equation of time (up to about 16 minutes) uses the usual approximation; minutes
 * don't matter here, since sunrise and sunset photos are hours from noon.
 */
export function solarHour(at: Date, longitude: number): number {
  const startOfYear = Date.UTC(at.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((at.getTime() - startOfYear) / 86_400_000) + 1;
  const b = (2 * Math.PI * (dayOfYear - 81)) / 365;
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const utcHours = at.getUTCHours() + at.getUTCMinutes() / 60 + at.getUTCSeconds() / 3600;
  const hours = utcHours + longitude / 15 + equationOfTime / 60;
  return ((hours % 24) + 24) % 24;
}

/** The hour on the clock in a time zone, or null if the time zone isn't known. */
function clockHour(at: Date, timeZone: string): number | null {
  try {
    const hour = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(at);
    const n = Number(hour);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/**
 * The automatic label (6.11a): before solar noon where the photo was taken is a Sunrise, after is a
 * Sunset. Without a place, the clock in the photo's time zone (before 12 noon is a Sunrise).
 * Without a time on the photo, or a time zone to read it in, Sunset.
 */
export function autoSkyMoment(
  takenAt: Date | null,
  location: Location | null,
  timeZone: string | null,
): { moment: SkyMoment; source: SkyMomentSource } {
  if (!takenAt) return { moment: "sunset", source: "default" };
  if (location) return { moment: solarHour(takenAt, location.longitude) < 12 ? "sunrise" : "sunset", source: "time" };
  const hour = timeZone ? clockHour(takenAt, timeZone) : null;
  if (hour === null) return { moment: "sunset", source: "default" };
  return { moment: hour < 12 ? "sunrise" : "sunset", source: "time" };
}

/** The label to save: the person's choice if they made one, else the automatic one. */
export function chooseSkyMoment(
  choice: SkyMoment | null,
  takenAt: Date | null,
  location: Location | null,
  timeZone: string | null,
): { moment: SkyMoment; source: SkyMomentSource } {
  return choice ? { moment: choice, source: "person" } : autoSkyMoment(takenAt, location, timeZone);
}

/** "sunset" or "sunrise", for wording such as "Louise shared a sunrise with you". */
export function skyWord(moment: SkyMoment): string {
  return moment;
}
