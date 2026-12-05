# Sunset Soul: Build Spec, New Contact Email and Finishing Part 1
**Status:** Ready for Steve · **Date:** December 2, 2026 · **Decided by:** Louise (product), written with Claude
**For:** Steve, or Claude Code working in this repo
**Phase number:** a small release. Do it **with the move to www.sunsetsoulstories.com** (Louise's checklist), before the FAQ page (pull request #62).
**Designs:** the sign-in "Check your email" screen (S2, dark and light) now shows the new address: https://claude.ai/artifact/XCsz8MDaV7vdQPb6UM5Wd2

Two small jobs:
1. **Change the contact email** people see in the app to **hello@sunsetsoulstories.com**.
2. **Finish Part 1 of the search plan** (`sunset-soul-build-spec-private-pages-out-of-search.md`). Shared sunsets already have `noindex`. Two pieces aren't in `main` yet: the robots.txt file and "hide everything by default." **Check first, and only add what's missing.**

The move of the web address itself (domains, redirects, `BETTER_AUTH_URL`, tests and monitoring) is in Louise's checklist and isn't repeated here.

---

## 1. Contact email: hello@sunsetsoulstories.com

Mail to hello@sunsetsoulstories.com is forwarded to Louise's inbox with **Cloudflare Email Routing** on sunsetsoulstories.com. Keep **hello@sunsetsoul.app** forwarding to the same inbox, so older messages still reach her.

### 1.1 The three places people see it

| Where | File | Change |
|---|---|---|
| Privacy and Terms pages | `apps/web/src/components/legal-page.tsx` | `CONTACT_EMAIL` becomes `hello@sunsetsoulstories.com` |
| Homepage Feedback link | `apps/web/src/app/page.tsx` | `FEEDBACK` becomes `mailto:hello@sunsetsoulstories.com?subject=Sunset%20Soul%20feedback` |
| Sign in, "Check your email" | `apps/web/src/app/sign-in/sign-in-form.tsx` | "It comes from hello@sunsetsoul.app." becomes "It comes from hello@sunsetsoulstories.com." |

### 1.2 Sign-in emails must match the Sign in screen
The Sign in screen tells people which address the email comes from, so it has to be true.
- Set up **sunsetsoulstories.com for sending** in Cloudflare Email Service (the DNS records that keep mail out of spam).
- Change `EMAIL_FROM` to `Sunset Soul <hello@sunsetsoulstories.com>` in `apps/web/wrangler.jsonc` and `apps/web/wrangler.e2e.jsonc`.
- Ship the Sign in screen change (1.1) in the **same release** as `EMAIL_FROM`. If sending from the new address isn't working yet, hold both and leave the screen saying hello@sunsetsoul.app until it is.
- Update `apps/web/src/lib/email.test.ts` if it checks the sending address.

### 1.3 Check
- [ ] Privacy and Terms show hello@sunsetsoulstories.com.
- [ ] The homepage Feedback link opens a new email to hello@sunsetsoulstories.com.
- [ ] A sign-in email arrives (inbox, not spam) **from** hello@sunsetsoulstories.com, and the Sign in screen says the same address.
- [ ] A test email to hello@sunsetsoulstories.com reaches Louise. So does one to hello@sunsetsoul.app.

---

## 2. Finish Part 1: robots.txt and "hide everything by default" (check first)

Full detail is in `sunset-soul-build-spec-private-pages-out-of-search.md`, sections 2 and 3. Below is what to check, and what to add only if it's missing.

**Already in `main` (December 2), keep as is:** `robots: { index: false }` on Share Pages (`/s/[id]`, `/s/set/[id]`) and on `/admin`.

### 2.1 Hide everything by default (Part 1, section 2.1)
**Check:** does the root layout (`apps/web/src/app/layout.tsx`) set `robots: { index: false, follow: false }`? Do `/`, `/privacy` and `/terms` set `robots: { index: true, follow: true }`?
**If not, add it:**
- Root layout: `robots: { index: false, follow: false }`, so every screen is hidden from search unless it says otherwise.
- `/`, `/privacy`, `/terms`: `robots: { index: true, follow: true }`. (When the FAQ is built, `/faq` gets the same.)
- Signed-in screens, sign-in, `/join` and `/s/[id]/join` then inherit "hidden" with no extra work.

### 2.2 Header on Share Pages (Part 1, section 2.2)
**Check:** does `curl -I https://www.sunsetsoulstories.com/s/<id>` show `X-Robots-Tag: noindex, nofollow`?
**If not, add it:** in `next.config` `headers()` (or middleware) for `/s/:path*`.

### 2.3 robots.txt (Part 1, section 3)
**Check:** does `https://www.sunsetsoulstories.com/robots.txt` load, with an AI-crawler group that has `Disallow: /s/`?
**If not, add it:** `apps/web/src/app/robots.ts`, exactly as in Part 1 section 3.4:
- All crawlers: allow `/`; disallow `/api/`, `/journal`, `/join`.
- The AI crawlers listed there (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`, `meta-externalagent`, `Amazonbot`): the same rules plus `Disallow: /s/`.
- **Don't** block Googlebot or Bingbot from `/s/` (they need to see the `noindex`), and don't block link-preview bots (iMessage, WhatsApp, Facebook and others).
- No `Sitemap:` line yet. The FAQ release (pull request #62) adds it, with the new address.

### 2.4 Check
- [ ] A Share Page's source has `noindex, nofollow`, and its response has the `X-Robots-Tag` header.
- [ ] `/journal` and `/sign-in` have `noindex`; `/`, `/privacy` and `/terms` don't.
- [ ] `/robots.txt` matches Part 1 section 3.4.
- [ ] A texted Share Page link still shows its photo preview.
- [ ] Tell Louise which of 2.1 to 2.3 were already done and which you added.

## Done when
- Everything in 1.3 and 2.4 is checked.
