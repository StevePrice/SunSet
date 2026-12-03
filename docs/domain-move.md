# Moving to sunsetsoulstories.com

The plan for moving Sunset Soul from `www.sunsetsoul.app` to **`www.sunsetsoulstories.com`**
(planned 2026-12-02).

## What we decided

| Question | Decision |
|---|---|
| Main address | `www.sunsetsoulstories.com`. The bare `sunsetsoulstories.com` redirects to it. |
| Where the new domain is | Cloudflare Registrar, on the same account as `sunsetsoul.app` |
| The old domain | Keep `sunsetsoul.app` for good. Every old address redirects to the new site, with the same path. |
| Product name | Stays "Sunset Soul". Only the web address changes. |
| Email address | `hello@sunsetsoulstories.com` sends the app's emails **and** receives mail (Cloudflare Email Routing, forwarded to your inbox). |

## What users will notice

- **Everyone is signed out once.** Sign-in cookies belong to one domain, and browsers won't send
  `www.sunsetsoul.app`'s cookies to the new domain. Nothing is lost: users just sign in again.
- **Old links keep working.** Share links (`/s/…`), invite links, campaign links and links in emails
  sent before the move all redirect to the same page on the new domain. A sign-in or reset link
  emailed just before the move still works, because the token is checked on the new domain.
- **Home-screen icons.** Anyone who added the site to their home screen should remove the icon and
  add it again from the new address. The old icon still opens the site, but it may open in the
  browser instead of full screen.
- **Emails come from `hello@sunsetsoulstories.com`.** Some users may want to add it to their contacts so it
  doesn't go to Junk.

## How it works after the move

```
www.sunsetsoulstories.com      ──► the site (sunset-staging Worker)
sunsetsoulstories.com          ──► 308 redirect ──► https://www.sunsetsoulstories.com/<same path>
www.sunsetsoul.app             ──► 308 redirect ──►        "
sunsetsoul.app                 ──► 308 redirect ──►        "
staging.sunsetsoul.app         ──► 308 redirect ──►        "
db.sunsetsoul.app              ──► unchanged (database TLS certificate, not a website)
```

All five web addresses stay attached to the one Worker. The redirects are in `next.config.ts`, the
same way `staging.sunsetsoul.app` and `sunsetsoul.app` are handled now.

---

## Step 1: Set up the new domain in Cloudflare (owner, no effect on users)

Do this a day or more before the move, because DNS and email checks take time.

1. **Check the zone.** In the Cloudflare dashboard, `sunsetsoulstories.com` should show as **Active**.
   Turn on **auto-renew** under Domain Registration.
2. **Copy the security settings from `sunsetsoul.app`.** Open both zones side by side and match
   these settings:
   - SSL/TLS → Overview: **Full (strict)**.
   - SSL/TLS → Edge Certificates: **Always Use HTTPS** on, minimum TLS version, and HSTS if
     `sunsetsoul.app` has it. `.app` addresses force HTTPS in every browser; `.com` addresses don't,
     so **Always Use HTTPS** matters more on the new domain.
   - Security: any WAF custom rules, rate-limiting rules, Bot Fight Mode settings.
   - Rules: any Redirect, Transform or Configuration rules.
   - Don't create DNS records for `www` or the bare domain by hand. Step 4's deploy creates them
     when it attaches the domains to the Worker.
3. **Turn on sending.** Go to Email → Email Sending and onboard `sunsetsoulstories.com`, as was done for
   `sunsetsoul.app`. Let Cloudflare add the SPF and DKIM records it lists.
4. **Turn on receiving.** Go to Email → Email Routing for `sunsetsoulstories.com` and let it add its
   MX and SPF records. Then:
   - **Destination address:** the inbox PMTCS's routing already forwards to
     (`fractalzencode.com` uses Email Routing on the same account), so it's already verified.
   - **Rule:** `hello@sunsetsoulstories.com` → that inbox.
   - Optionally, a catch-all rule to the same inbox, so mistyped addresses such as `support@` still
     arrive.
5. **Check there is only one SPF record.** Look at DNS → Records → TXT at the root
   (`sunsetsoulstories.com`). There must be exactly **one** `v=spf1 …` record. If sending and routing each
   added one, combine them into a single record, for example
   `v=spf1 include:_spf.mx.cloudflare.net include:<sending include> ~all`. Two SPF records make
   both fail.
6. **Add DMARC.** Add a TXT record named `_dmarc`, value
   `v=DMARC1; p=none; rua=mailto:hello@sunsetsoulstories.com`. Start with `p=none`. After a few weeks of
   clean reports, change it to `p=quarantine`.
7. **Do the same for `sunsetsoul.app` receiving (recommended).** Turn on Email Routing for
   `sunsetsoul.app` too, with `hello@sunsetsoul.app` → the same inbox. Today mail to that address
   bounces. After the move, users will still reply to old emails and use the address printed on
   old pages.
8. **Test receiving.** From a personal account, email `hello@sunsetsoulstories.com` and check it arrives.

## Step 2: Code changes (branch `domain-move`, PR into `Steve`)

The domain lives in one place in the code: [apps/web/src/lib/site.ts](../apps/web/src/lib/site.ts)
exports `SITE_HOST`, `CONTACT_EMAIL`, `REDIRECT_HOSTS` and `siteRedirects()`. The pages and
`next.config.ts` import them. The config files (`wrangler*.jsonc`, workflows) can't import them,
so they keep the literal values.

### Configuration

| File | Change |
|---|---|
| [apps/web/wrangler.jsonc](../apps/web/wrangler.jsonc) | `BETTER_AUTH_URL` → `https://www.sunsetsoulstories.com`. `EMAIL_FROM` → `Sunset Soul <hello@sunsetsoulstories.com>`. Under `routes`, add `www.sunsetsoulstories.com` and `sunsetsoulstories.com` (`custom_domain: true`). **Keep** `www.sunsetsoul.app`, `sunsetsoul.app` and `staging.sunsetsoul.app`. Update the comment above `routes`. |
| [apps/web/next.config.ts](../apps/web/next.config.ts) | The hosts that redirect become `sunsetsoulstories.com`, `www.sunsetsoul.app`, `sunsetsoul.app` and `staging.sunsetsoul.app`. Destination: `https://www.sunsetsoulstories.com/:path*`. Keep `permanent: true` (308, so form posts keep their method). Update the comment. |
| [apps/web/wrangler.e2e.jsonc](../apps/web/wrangler.e2e.jsonc) | `EMAIL_FROM` → the new address (tests only, for consistency). |

`BETTER_AUTH_URL` feeds everything that builds a full link, so these follow automatically: sign-in,
confirmation and reset links in emails, the email logo, share and set links, invite links and
messages, Open Graph preview URLs, and the homepage's canonical URL. Better Auth trusts its own
`baseURL` origin, so no `trustedOrigins` change is needed.

### App text

| File | Change |
|---|---|
| [apps/web/src/components/legal-page.tsx:11](../apps/web/src/components/legal-page.tsx#L11) | `CONTACT_EMAIL`: move it to `lib/site.ts` (new address) and import it here. Shown on Privacy and Terms. |
| [apps/web/src/app/page.tsx:21](../apps/web/src/app/page.tsx#L21) | Homepage feedback `mailto:` → build it from `CONTACT_EMAIL`. |
| [apps/web/src/app/sign-in/sign-in-form.tsx:226](../apps/web/src/app/sign-in/sign-in-form.tsx#L226) | "It comes from hello@sunsetsoul.app." → use `CONTACT_EMAIL`. |

### Tests

These pass either way because they use their own sample URLs, but update them so nothing in the
repo still names the old domain as current:

- [apps/web/src/lib/email.test.ts](../apps/web/src/lib/email.test.ts)
- [apps/web/src/lib/home-tracking.test.ts](../apps/web/src/lib/home-tracking.test.ts)
- [apps/web/src/lib/invite-message.test.ts](../apps/web/src/lib/invite-message.test.ts)
- [apps/web/e2e/start-server.mjs:52](../apps/web/e2e/start-server.mjs#L52) (comment only)

A new unit test, [apps/web/src/lib/site.test.ts](../apps/web/src/lib/site.test.ts), checks the
redirect list: each old host maps to the new destination, and `www.sunsetsoulstories.com` doesn't
redirect to itself, which would cause a loop.

### CI and monitoring

| File | Change |
|---|---|
| [.github/workflows/deploy-staging.yml](../.github/workflows/deploy-staging.yml) | `E2E_BASE_URL` → `https://www.sunsetsoulstories.com` (line 118), and the comment on line 8. |
| [.github/workflows/uptime.yml](../.github/workflows/uptime.yml) | The health URL and error message → `www.sunsetsoulstories.com`. The check only accepts 200, so after the move the old URL's 308 **fails and alerts**. Scheduled workflows run `main`'s copy, so this fix only takes effect once `Steve` → `main` is done (Step 4.6). |

### Other files

- [calibration/run.mjs:35](../calibration/run.mjs#L35): the User-Agent URL.
- Docs that describe how things are **now**: update the addresses in
  [docs/analytics.md](analytics.md) (campaign link example),
  [docs/backups.md](backups.md) and [docs/ci-credentials.md](ci-credentials.md).
- [app-strategy-phases.md](../app-strategy-phases.md): add an "Update (date): the site moves to
  `www.sunsetsoulstories.com`" note, like the 2026-11-28 one. Change the **Domain** line at the top. Leave
  the history entries as written.
- Build specs (`sunset-soul-build-spec-*.md`) and `design/screens/README.md` are records of what
  was specified. Leave them alone.
- **Not changed:** anything about `db.sunsetsoul.app`. That's the database's TLS certificate name
  (Origin CA certificate, 15 years), reached through the tunnel. It keeps working while we keep
  `sunsetsoul.app`.

## Step 3: Other accounts and settings to check (owner)

- **Worker secrets and GitHub secrets.** Check whether `ADMIN_EMAILS` (Worker secret) or
  `E2E_USER_EMAIL` (GitHub secret) contain an `@sunsetsoul.app` address. If they do, it keeps
  working as long as that address receives mail (Step 1.7). Change it only if you want to.
- **Google and Apple sign-in.** The checklist shows these aren't set up yet. When they are, use
  `https://www.sunsetsoulstories.com/api/auth/callback/google` (and `/apple`), with authorized domain
  `sunsetsoulstories.com`. If either has been set up since, add the new redirect URI **before** the move,
  and keep the old one.
- **PostHog.** Events are sent from the server, so the key doesn't change. In Project settings, add
  `https://www.sunsetsoulstories.com` to **Authorized URLs** if it has any. Saved insights that filter on
  `$host` or the current URL need the new host added.
- **Google Search Console (optional for the beta).** Add and verify `sunsetsoulstories.com`, then use
  **Change of Address** on the `sunsetsoul.app` property.
- **Anywhere else the link appears:** social profiles, the beta recruiting message, email
  signatures, QR codes, app-store drafts. The old links redirect, but update them over time.
- **Later (Phase 8, the phone apps):** universal links and app links point at `www.sunsetsoulstories.com`.

## Step 4: The move

Choose a quiet time, such as an evening when few beta users are active.

1. **Merge the `domain-move` PR into `Steve`.** Check CI is green first.
2. **Deploy from the laptop, not GitHub Actions.** The CI token has no zone rights, so it can't
   attach the new custom domains. Wrangler's login on the laptop can, as when `www.sunsetsoul.app`
   was added.
   ```sh
   git checkout Steve && git pull
   cd apps/web && npm run deploy
   ```
   This attaches `www.sunsetsoulstories.com` and `sunsetsoulstories.com` (creating their DNS records and
   certificates), switches `BETTER_AUTH_URL`, and starts the redirects. There are no migrations
   in this change. Certificates usually take a few minutes. Until then the new domain can show a
   certificate error, while the old addresses already redirect to it. Run the next step's checks
   in the first minutes.
3. **Run "Deploy to staging" from GitHub Actions** (`gh workflow run deploy-staging.yml -f ref=Steve`).
   This records a deploy from CI and runs the `@staging` smoke tests against the new address. It
   rolls back if they fail.
4. **Check it yourself:**
   - `curl -sI https://www.sunsetsoul.app/privacy` shows `308` and `location: https://www.sunsetsoulstories.com/privacy`.
     Do the same for `sunsetsoul.app`, `staging.sunsetsoul.app` and `sunsetsoulstories.com`.
   - Make sure the query string survives the redirect:
     `curl -sI "https://sunsetsoul.app/?utm_source=test"`.
   - `https://www.sunsetsoulstories.com/api/health` returns 200, and `https://www.sunsetsoulstories.com/` doesn't
     redirect (no loop).
   - Sign in by password and by magic link. The email comes **from `hello@sunsetsoulstories.com`**, the
     link and logo use the new domain, and the link signs you in.
   - In Gmail, use "Show original" on that email. **SPF, DKIM and DMARC: PASS**. Try an iCloud
     and an Outlook address too.
   - Reply to that email and check the reply arrives in your inbox.
   - Open an **old** share link (`https://www.sunsetsoul.app/s/<id>`). It lands on the new address,
     and pasting the new link into Messages shows the photo preview.
   - Share a new sunset and invite a friend. The links use the new domain.
5. **If something is badly wrong:** `cd apps/web && npx wrangler rollback`. That brings back the old
   `BETTER_AUTH_URL` and redirects. The new domains stay attached, which does no harm. Fix the
   problem and deploy again.
6. **Merge `Steve` → `main` soon after**, so the scheduled uptime check uses the new URL. Until
   then it fails every 15 minutes, because the old URL now returns a redirect.
7. **Tell the beta users:** the new address, that they'll need to sign in once, to re-add the
   home-screen icon, and that emails now come from `hello@sunsetsoulstories.com`.

## Step 5: Afterwards

- Watch Workers logs for a day for auth errors, and watch the inbox for DMARC reports.
- After about four weeks of clean reports, change DMARC to `p=quarantine`.
- Keep `sunsetsoul.app` on auto-renew, and leave its redirect routes and Email Routing on.
- Remove `staging.sunsetsoul.app` when old staging links no longer matter. That was already
  planned. Leave `www.sunsetsoul.app` and `sunsetsoul.app` attached permanently.
