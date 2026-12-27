// Homepage tracking (Homepage Build Spec 5): the campaign a link came from (utm_source,
// utm_medium, utm_campaign), kept for a day so it can go with "Start your own Journal" and
// sign-up, and a random id per browser so PostHog can count unique visitors. Pure helpers; the
// cookies are set by app/api/home-visit, which the homepage calls once it has loaded.

/** A random id for counting homepage visitors. Nothing else is stored with it. */
export const HOME_VISITOR_COOKIE = "ss_home";
export const HOME_VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** 22 base62 characters, like the share page's visitor ids. */
export function newVisitorId(): string {
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let id = "";
  while (id.length < 22) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && id.length < 22) id += alphabet[b % 62];
  }
  return id;
}

export function parseHomeVisitorId(value: string | null | undefined): string | null {
  return value && /^[0-9A-Za-z]{22}$/.test(value) ? value : null;
}

/** The PostHog id for a homepage visitor, before they have an account. */
export function homeDistinctIdFor(visitorId: string): string {
  return `home-${visitorId}`;
}

/** The campaign values from the link, for a day. */
export const UTM_COOKIE = "ss_utm";
export const UTM_COOKIE_MAX_AGE = 24 * 60 * 60;

export type Utm = { utm_source: string | null; utm_medium: string | null; utm_campaign: string | null };

const KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;

/** Letters, digits and a few separators, up to 64 characters; anything else is dropped. */
function clean(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v && /^[\w.~+ -]{1,64}$/.test(v) ? v : null;
}

/** The UTM values in a URL's query string, or null when there are none. */
export function utmFromSearchParams(params: URLSearchParams): Utm | null {
  const utm = Object.fromEntries(KEYS.map((k) => [k, clean(params.get(k))])) as Utm;
  return KEYS.some((k) => utm[k]) ? utm : null;
}

/** For the cookie: the three values as a query string. */
export function serializeUtm(utm: Utm): string {
  const params = new URLSearchParams();
  for (const k of KEYS) if (utm[k]) params.set(k, utm[k]);
  return params.toString();
}

export function parseUtmCookie(value: string | null | undefined): Utm | null {
  if (!value) return null;
  try {
    return utmFromSearchParams(new URLSearchParams(decodeURIComponent(value)));
  } catch {
    return null;
  }
}

/** The values to send with an event: every key present, null when unknown. */
export function utmProperties(utm: Utm | null): Utm {
  return { utm_source: utm?.utm_source ?? null, utm_medium: utm?.utm_medium ?? null, utm_campaign: utm?.utm_campaign ?? null };
}

/** A cookie's value from a raw Cookie header (Better Auth hooks get the header, not a cookie store). */
export function cookieFromHeader(header: string | null | undefined, name: string): string | null {
  for (const part of (header ?? "").split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
}

/** Only the host of the page that linked here (never the path, which can carry personal details). */
export function referrerHost(referrer: string | null | undefined, ownHost: string | null): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).host;
    return host && host !== ownHost ? host : null;
  } catch {
    return null;
  }
}

/** Which Start your own Journal button was tapped: the homepage's two, or the FAQ's. */
export type HomeButton = "hero" | "closing" | "faq";
export function parseHomeButton(value: string | null): HomeButton | null {
  return value === "hero" || value === "closing" || value === "faq" ? value : null;
}
