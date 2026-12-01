// "Right now, the sun is setting over [place]." on the homepage (Homepage Build Spec 2.3): from
// the current time alone, a well-known place where the sun is closest to setting. No user data and
// no server call; the page works it out again every minute.

export type Place = { name: string; lat: number; lon: number };

// Recognizable coastal cities and landmarks, spread around the world so that one is always near
// sunset (the sun sets about 15° of longitude further west every hour).
export const PLACES: Place[] = [
  { name: "Carlsbad, California", lat: 33.16, lon: -117.35 },
  { name: "San Francisco, California", lat: 37.77, lon: -122.42 },
  { name: "Vancouver, Canada", lat: 49.28, lon: -123.12 },
  { name: "Honolulu, Hawaii", lat: 21.31, lon: -157.86 },
  { name: "Papeete, Tahiti", lat: -17.54, lon: -149.57 },
  { name: "Apia, Samoa", lat: -13.83, lon: -171.76 },
  { name: "Cabo San Lucas, Mexico", lat: 22.89, lon: -109.91 },
  { name: "Puerto Vallarta, Mexico", lat: 20.65, lon: -105.23 },
  { name: "the Grand Canyon, Arizona", lat: 36.06, lon: -112.14 },
  { name: "the Galápagos Islands, Ecuador", lat: -0.74, lon: -90.31 },
  { name: "Chicago, Illinois", lat: 41.88, lon: -87.63 },
  { name: "Key West, Florida", lat: 24.56, lon: -81.78 },
  { name: "Lima, Peru", lat: -12.05, lon: -77.04 },
  { name: "Cartagena, Colombia", lat: 10.39, lon: -75.51 },
  { name: "New York, New York", lat: 40.71, lon: -74.01 },
  { name: "Halifax, Canada", lat: 44.65, lon: -63.58 },
  { name: "Buenos Aires, Argentina", lat: -34.6, lon: -58.38 },
  { name: "Rio de Janeiro, Brazil", lat: -22.91, lon: -43.17 },
  { name: "the Azores, Portugal", lat: 37.74, lon: -25.67 },
  { name: "Reykjavík, Iceland", lat: 64.15, lon: -21.94 },
  { name: "Dakar, Senegal", lat: 14.72, lon: -17.47 },
  { name: "Lisbon, Portugal", lat: 38.72, lon: -9.14 },
  { name: "Dublin, Ireland", lat: 53.35, lon: -6.26 },
  { name: "Barcelona, Spain", lat: 41.39, lon: 2.17 },
  { name: "Nice, France", lat: 43.7, lon: 7.27 },
  { name: "the Amalfi Coast, Italy", lat: 40.63, lon: 14.6 },
  { name: "Cape Town, South Africa", lat: -33.92, lon: 18.42 },
  { name: "Santorini, Greece", lat: 36.39, lon: 25.46 },
  { name: "Istanbul, Türkiye", lat: 41.01, lon: 28.98 },
  { name: "the Pyramids of Giza, Egypt", lat: 29.98, lon: 31.13 },
  { name: "Zanzibar, Tanzania", lat: -6.16, lon: 39.19 },
  { name: "Dubai, United Arab Emirates", lat: 25.2, lon: 55.27 },
  { name: "Mauritius", lat: -20.16, lon: 57.5 },
  { name: "Mumbai, India", lat: 19.08, lon: 72.88 },
  { name: "the Maldives", lat: 4.18, lon: 73.51 },
  { name: "Colombo, Sri Lanka", lat: 6.93, lon: 79.86 },
  { name: "Kathmandu, Nepal", lat: 27.72, lon: 85.32 },
  { name: "Phuket, Thailand", lat: 7.88, lon: 98.39 },
  { name: "Singapore", lat: 1.35, lon: 103.82 },
  { name: "Hong Kong", lat: 22.32, lon: 114.17 },
  { name: "Bali, Indonesia", lat: -8.41, lon: 115.19 },
  { name: "Perth, Australia", lat: -31.95, lon: 115.86 },
  { name: "Manila, Philippines", lat: 14.6, lon: 120.98 },
  { name: "Darwin, Australia", lat: -12.46, lon: 130.84 },
  { name: "Tokyo, Japan", lat: 35.68, lon: 139.69 },
  { name: "Sydney, Australia", lat: -33.87, lon: 151.21 },
  { name: "Queenstown, New Zealand", lat: -45.03, lon: 168.66 },
  { name: "Auckland, New Zealand", lat: -36.85, lon: 174.76 },
  { name: "Suva, Fiji", lat: -18.14, lon: 178.44 },
  // More places where sunsets would otherwise be far apart (the Pacific, the Atlantic, Asia).
  { name: "Seattle, Washington", lat: 47.61, lon: -122.33 },
  { name: "Big Sur, California", lat: 36.27, lon: -121.81 },
  { name: "Los Angeles, California", lat: 34.05, lon: -118.24 },
  { name: "Juneau, Alaska", lat: 58.3, lon: -134.42 },
  { name: "Anchorage, Alaska", lat: 61.22, lon: -149.9 },
  { name: "Maui, Hawaii", lat: 20.88, lon: -156.68 },
  { name: "Kauai, Hawaii", lat: 22.08, lon: -159.5 },
  { name: "the Marquesas Islands, French Polynesia", lat: -9.0, lon: -140.0 },
  { name: "Bora Bora, French Polynesia", lat: -16.5, lon: -151.74 },
  { name: "Rarotonga, Cook Islands", lat: -21.21, lon: -159.78 },
  { name: "Nukuʻalofa, Tonga", lat: -21.14, lon: -175.2 },
  { name: "Easter Island, Chile", lat: -27.11, lon: -109.35 },
  { name: "Wellington, New Zealand", lat: -41.29, lon: 174.78 },
  { name: "Christchurch, New Zealand", lat: -43.53, lon: 172.64 },
  { name: "Port Vila, Vanuatu", lat: -17.73, lon: 168.32 },
  { name: "Nouméa, New Caledonia", lat: -22.27, lon: 166.45 },
  { name: "Brisbane, Australia", lat: -27.47, lon: 153.03 },
  { name: "Hobart, Australia", lat: -42.88, lon: 147.33 },
  { name: "Melbourne, Australia", lat: -37.81, lon: 144.96 },
  { name: "Cairns, Australia", lat: -16.92, lon: 145.77 },
  { name: "Guam", lat: 13.44, lon: 144.79 },
  { name: "Sapporo, Japan", lat: 43.06, lon: 141.35 },
  { name: "Kyoto, Japan", lat: 35.01, lon: 135.77 },
  { name: "Okinawa, Japan", lat: 26.21, lon: 127.68 },
  { name: "Seoul, South Korea", lat: 37.57, lon: 126.98 },
  { name: "Taipei, Taiwan", lat: 25.03, lon: 121.56 },
  { name: "the Great Wall, China", lat: 40.43, lon: 116.57 },
  { name: "Ha Long Bay, Vietnam", lat: 20.91, lon: 107.18 },
  { name: "Jakarta, Indonesia", lat: -6.2, lon: 106.85 },
  { name: "Kuala Lumpur, Malaysia", lat: 3.14, lon: 101.69 },
  { name: "Bangkok, Thailand", lat: 13.76, lon: 100.5 },
  { name: "Kolkata, India", lat: 22.57, lon: 88.36 },
  { name: "Chennai, India", lat: 13.08, lon: 80.27 },
  { name: "the Taj Mahal, India", lat: 27.17, lon: 78.04 },
  { name: "Goa, India", lat: 15.5, lon: 73.83 },
  { name: "Muscat, Oman", lat: 23.59, lon: 58.41 },
  { name: "the Seychelles", lat: -4.62, lon: 55.45 },
  { name: "Tenerife, Canary Islands", lat: 28.29, lon: -16.63 },
  { name: "Madeira, Portugal", lat: 32.65, lon: -16.91 },
  { name: "Praia, Cape Verde", lat: 14.93, lon: -23.51 },
  { name: "Recife, Brazil", lat: -8.05, lon: -34.88 },
  { name: "Salvador, Brazil", lat: -12.97, lon: -38.5 },
  { name: "Fortaleza, Brazil", lat: -3.72, lon: -38.54 },
  { name: "Nuuk, Greenland", lat: 64.18, lon: -51.72 },
  { name: "St. John's, Newfoundland", lat: 47.56, lon: -52.71 },
  { name: "Montevideo, Uruguay", lat: -34.9, lon: -56.16 },
  { name: "Bridgetown, Barbados", lat: 13.1, lon: -59.62 },
  { name: "Bermuda", lat: 32.3, lon: -64.78 },
  { name: "San Juan, Puerto Rico", lat: 18.47, lon: -66.11 },
  { name: "Ushuaia, Argentina", lat: -54.8, lon: -68.3 },
  { name: "Aruba", lat: 12.52, lon: -70.03 },
  { name: "Valparaíso, Chile", lat: -33.05, lon: -71.62 },
  { name: "Boston, Massachusetts", lat: 42.36, lon: -71.06 },
  { name: "Machu Picchu, Peru", lat: -13.16, lon: -72.55 },
  { name: "Miami, Florida", lat: 25.76, lon: -80.19 },
  { name: "Havana, Cuba", lat: 23.11, lon: -82.37 },
  { name: "Cancún, Mexico", lat: 21.16, lon: -86.85 },
  { name: "Yosemite, California", lat: 37.87, lon: -119.54 },
  { name: "Lake Tahoe, California", lat: 39.1, lon: -120.03 },
  { name: "Banff, Canada", lat: 51.18, lon: -115.57 },
  { name: "Sedona, Arizona", lat: 34.87, lon: -111.76 },
  { name: "Monument Valley, Arizona", lat: 36.98, lon: -110.11 },
  { name: "Mazatlán, Mexico", lat: 23.25, lon: -106.41 },
  { name: "Santa Fe, New Mexico", lat: 35.69, lon: -105.94 },
  { name: "Mount Rushmore, South Dakota", lat: 43.88, lon: -103.46 },
  { name: "Galveston, Texas", lat: 29.3, lon: -94.8 },
  { name: "New Orleans, Louisiana", lat: 29.95, lon: -90.07 },
];

const RAD = Math.PI / 180;
// The sun looks like it's touching the horizon at about −0.8° (refraction and its own size).
const HORIZON = -0.83;
/** How far from a place's sunset still counts as "setting right now". */
export const MAX_MINUTES = 45;

function sunToday(at: Date) {
  const dayOfYear = Math.floor((at.getTime() - Date.UTC(at.getUTCFullYear(), 0, 1)) / 86_400_000) + 1;
  const b = (2 * Math.PI * (dayOfYear - 81)) / 365;
  return {
    equationOfTime: 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b),
    declination: -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10)),
  };
}

/** Local apparent solar time at a longitude, in hours (12 is solar noon). */
function solarHours(at: Date, lon: number, equationOfTime: number): number {
  const utcHours = at.getUTCHours() + at.getUTCMinutes() / 60 + at.getUTCSeconds() / 3600;
  return (((utcHours + lon / 15 + equationOfTime / 60) % 24) + 24) % 24;
}

/** The sun's height above the horizon in degrees, and whether it's going down (afternoon). */
export function sunPosition(at: Date, lat: number, lon: number): { altitude: number; setting: boolean } {
  const { equationOfTime, declination } = sunToday(at);
  const hourAngle = (solarHours(at, lon, equationOfTime) - 12) * 15;
  const sinAlt =
    Math.sin(lat * RAD) * Math.sin(declination * RAD) +
    Math.cos(lat * RAD) * Math.cos(declination * RAD) * Math.cos(hourAngle * RAD);
  return { altitude: Math.asin(sinAlt) / RAD, setting: hourAngle > 0 };
}

/**
 * Minutes from today's sunset at a place: negative before it, positive after. Null where the sun
 * doesn't set today (polar day or night).
 */
export function minutesFromSunset(at: Date, lat: number, lon: number): number | null {
  const { equationOfTime, declination } = sunToday(at);
  const cosH =
    (Math.sin(HORIZON * RAD) - Math.sin(lat * RAD) * Math.sin(declination * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(declination * RAD));
  if (cosH < -1 || cosH > 1) return null;
  const sunsetHours = 12 + Math.acos(cosH) / RAD / 15;
  const minutes = (solarHours(at, lon, equationOfTime) - sunsetHours) * 60;
  // The nearest sunset, today's or yesterday's/tomorrow's.
  return ((((minutes + 720) % 1440) + 1440) % 1440) - 720;
}

/** The place whose sunset is closest to right now (within MAX_MINUTES), or null if none is. */
export function sunsetPlace(at: Date, places: Place[] = PLACES): Place | null {
  let best: { place: Place; distance: number } | null = null;
  for (const place of places) {
    const minutes = minutesFromSunset(at, place.lat, place.lon);
    if (minutes === null || Math.abs(minutes) > MAX_MINUTES) continue;
    if (!best || Math.abs(minutes) < best.distance) best = { place, distance: Math.abs(minutes) };
  }
  return best?.place ?? null;
}
