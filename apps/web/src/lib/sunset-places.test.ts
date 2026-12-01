import { describe, expect, it } from "vitest";
import { minutesFromSunset, PLACES, sunPosition, sunsetPlace } from "./sunset-places";

describe("sunPosition", () => {
  it("has the sun high at solar noon and below the horizon at midnight", () => {
    // Lisbon, the June solstice: noon sun about 75° up; midnight well below.
    expect(sunPosition(new Date("2026-06-21T12:45:00Z"), 38.72, -9.14).altitude).toBeGreaterThan(70);
    expect(sunPosition(new Date("2026-06-21T00:45:00Z"), 38.72, -9.14).altitude).toBeLessThan(-20);
  });

  it("puts the sun on the horizon, going down, at Carlsbad's real sunset time", () => {
    // Sunset in Carlsbad on 2026-11-30 is about 4:43 pm PST (00:43 UTC on Dec 1).
    const { altitude, setting } = sunPosition(new Date("2026-12-01T00:43:00Z"), 33.16, -117.35);
    expect(setting).toBe(true);
    expect(altitude).toBeGreaterThan(-2.5);
    expect(altitude).toBeLessThan(1);
  });

  it("knows a sunrise from a sunset", () => {
    // Carlsbad at about 6:40 am PST: the sun is on the horizon but coming up.
    expect(sunPosition(new Date("2026-11-30T14:40:00Z"), 33.16, -117.35).setting).toBe(false);
  });
});

describe("minutesFromSunset", () => {
  it("is about zero at Carlsbad's sunset, negative before and positive after", () => {
    expect(Math.abs(minutesFromSunset(new Date("2026-12-01T00:43:00Z"), 33.16, -117.35)!)).toBeLessThan(6);
    expect(minutesFromSunset(new Date("2026-12-01T00:13:00Z"), 33.16, -117.35)).toBeLessThan(-20);
    expect(minutesFromSunset(new Date("2026-12-01T01:13:00Z"), 33.16, -117.35)).toBeGreaterThan(20);
  });

  it("is null where the sun doesn't set (the Arctic in June)", () => {
    expect(minutesFromSunset(new Date("2026-06-21T22:00:00Z"), 78.22, 15.65)).toBeNull();
  });
});

describe("sunsetPlace", () => {
  it("picks Carlsbad at Carlsbad's sunset", () => {
    const place = sunsetPlace(new Date("2026-12-01T00:43:00Z"), PLACES);
    // Carlsbad or a neighbour on about the same longitude (San Diego's coast, Baja).
    expect(place && Math.abs(place.lon - -117.35)).toBeLessThan(8);
  });

  it("finds a place almost all the time, all year", () => {
    // The only gaps are a few minutes on some winter days, when the sun is setting over the open
    // Pacific; the line is hidden then.
    let missing = 0;
    let checked = 0;
    for (let day = 0; day < 365; day += 2) {
      for (let minute = 0; minute < 24 * 60; minute += 5) {
        checked++;
        if (!sunsetPlace(new Date(Date.UTC(2026, 0, 1 + day, 0, minute)))) missing++;
      }
    }
    expect(missing / checked).toBeLessThan(0.001);
  });

  it("only picks a place within 45 minutes of its sunset", () => {
    for (let minute = 0; minute < 24 * 60; minute += 7) {
      const at = new Date(Date.UTC(2026, 5, 21, 0, minute));
      const place = sunsetPlace(at);
      if (place) expect(Math.abs(minutesFromSunset(at, place.lat, place.lon)!)).toBeLessThanOrEqual(45);
    }
  });

  it("has no place twice", () => {
    expect(new Set(PLACES.map((p) => p.name)).size).toBe(PLACES.length);
  });

  it("returns null when nothing is near sunset", () => {
    expect(sunsetPlace(new Date("2026-06-21T12:45:00Z"), [{ name: "Lisbon, Portugal", lat: 38.72, lon: -9.14 }])).toBeNull();
  });
});
