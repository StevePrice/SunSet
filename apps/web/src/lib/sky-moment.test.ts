import { describe, expect, it } from "vitest";
import { autoSkyMoment, chooseSkyMoment, isSkyMoment, solarHour } from "./sky-moment";

const carlsbad = { latitude: 33.16, longitude: -117.35 };
const tokyo = { latitude: 35.68, longitude: 139.69 };

describe("solar time", () => {
  it("is about noon when it's noon UTC on the prime meridian", () => {
    // Late March: the equation of time is about -6 minutes.
    expect(solarHour(new Date("2026-03-22T12:00:00Z"), 0)).toBeCloseTo(11.9, 1);
  });

  it("is about 6am in Carlsbad at 6am Pacific in March", () => {
    // 06:00 PDT is 13:00 UTC; Carlsbad's longitude puts solar time 7h49m behind UTC.
    expect(solarHour(new Date("2026-03-22T13:00:00Z"), carlsbad.longitude)).toBeCloseTo(5.1, 0);
  });

  it("wraps around midnight", () => {
    const hour = solarHour(new Date("2026-06-01T02:00:00Z"), carlsbad.longitude);
    expect(hour).toBeGreaterThan(17);
    expect(hour).toBeLessThan(19);
  });
});

describe("the Sunrise or Sunset label (PRD 6.11a)", () => {
  it("is Sunrise before solar noon where the photo was taken, Sunset after", () => {
    // 6:45am and 4:50pm in Carlsbad in November (PST, UTC-8).
    expect(autoSkyMoment(new Date("2026-11-29T14:45:00Z"), carlsbad, "America/Los_Angeles")).toEqual({ moment: "sunrise", source: "time" });
    expect(autoSkyMoment(new Date("2026-11-30T00:50:00Z"), carlsbad, "America/Los_Angeles")).toEqual({ moment: "sunset", source: "time" });
  });

  it("uses the place, not the phone's time zone, when there's a place", () => {
    // 6:30am in Tokyo is 21:30 UTC the day before: still a sunrise, whatever the phone says.
    expect(autoSkyMoment(new Date("2026-11-28T21:30:00Z"), tokyo, "America/Los_Angeles").moment).toBe("sunrise");
  });

  it("uses the clock in the time zone when there's no place", () => {
    expect(autoSkyMoment(new Date("2026-11-29T14:45:00Z"), null, "America/Los_Angeles")).toEqual({ moment: "sunrise", source: "time" });
    // 11am is still a sunrise; 12 noon is a sunset.
    expect(autoSkyMoment(new Date("2026-11-29T19:00:00Z"), null, "America/Los_Angeles").moment).toBe("sunrise");
    expect(autoSkyMoment(new Date("2026-11-29T20:00:00Z"), null, "America/Los_Angeles").moment).toBe("sunset");
  });

  it("is Sunset when the photo has no time, or there's nothing to read the time in", () => {
    expect(autoSkyMoment(null, carlsbad, "America/Los_Angeles")).toEqual({ moment: "sunset", source: "default" });
    expect(autoSkyMoment(new Date("2026-11-29T14:45:00Z"), null, null)).toEqual({ moment: "sunset", source: "default" });
    expect(autoSkyMoment(new Date("2026-11-29T14:45:00Z"), null, "Not/AZone")).toEqual({ moment: "sunset", source: "default" });
  });

  it("lets the person's choice win", () => {
    expect(chooseSkyMoment("sunset", new Date("2026-11-29T14:45:00Z"), carlsbad, null)).toEqual({ moment: "sunset", source: "person" });
    expect(chooseSkyMoment(null, new Date("2026-11-29T14:45:00Z"), carlsbad, null)).toEqual({ moment: "sunrise", source: "time" });
  });

  it("accepts only the two labels", () => {
    expect(isSkyMoment("sunrise")).toBe(true);
    expect(isSkyMoment("sunset")).toBe(true);
    expect(isSkyMoment("dusk")).toBe(false);
  });
});
