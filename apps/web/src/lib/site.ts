// The site's address and email (moved from www.sunsetsoul.app on the domain move, docs/domain-move.md).
// The full origin the app builds links from is BETTER_AUTH_URL in wrangler.jsonc; keep the two in step.
// Plain constants with no imports, so next.config.ts can use this file too.

export const SITE_HOST = "www.sunsetsoulstories.com";

/**
 * For the public pages' metadata (the homepage, Privacy, Terms and the FAQ): listed in search.
 * Everything else inherits "hidden" from the root layout.
 */
export const PUBLIC_ROBOTS = { index: true, follow: true } as const;

/** Sends the app's emails (EMAIL_FROM in wrangler.jsonc) and receives mail (Cloudflare Email Routing). */
export const CONTACT_EMAIL = "hello@sunsetsoulstories.com";

/**
 * The other addresses attached to the Worker (wrangler.jsonc routes). They exist only to send people
 * on to SITE_HOST with the same path and query string, so links already sent keep working: the bare
 * new domain, and every sunsetsoul.app address (kept for good).
 */
export const REDIRECT_HOSTS = ["sunsetsoulstories.com", "www.sunsetsoul.app", "sunsetsoul.app", "staging.sunsetsoul.app"];

export function siteRedirects() {
  return REDIRECT_HOSTS.map((host) => ({
    source: "/:path*",
    has: [{ type: "host" as const, value: host }],
    destination: `https://${SITE_HOST}/:path*`,
    // 308: form posts keep their method.
    permanent: true,
  }));
}
