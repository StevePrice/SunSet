# Sunset Soul — Build Spec: Keep Private Pages Out of Search
**Status:** Ready for Steve · **Date:** November 30, 2026 · **Decided by:** Louise (product), written with Claude
**For:** Steve, or Claude Code working in this repo
**Phase number:** a small release. Please give it a number in `app-strategy-phases.md`. Ship it **with the homepage release, or right after it.**
**Part of:** Louise's search and AI answer (SEO and AEO) plan. This is Part 1. Part 2 (FAQ, How it works and About pages, sitemap, structured data and the rest) will come as its own spec later.

> **Address update, December 2, 2026:** the site moved from sunsetsoul.app to **www.sunsetsoulstories.com** (old addresses redirect). Wherever this spec says `sunsetsoul.app`, read `www.sunsetsoulstories.com`.

## Deadline
**Before beta testers start sharing sunsets.** Once a Share Page link is posted anywhere public (a Facebook post, a forum, a group chat that's indexed), search engines can find it. It's much easier to keep a page out of Google than to get it removed later.

## Why
Share Pages hold people's own photos, stories, first names and voice recordings. They're open to anyone with the link, which is right for sharing. But a beta tester's story should never turn up in a Google search for their town or their mother's name, and it shouldn't be collected by AI companies to train their models.

Today nothing tells search engines or AI crawlers to stay away from these pages.

This spec does two things:
1. Tells search engines **not to list** Share Pages or any private screen (a `noindex` tag).
2. Tells AI crawlers **not to read** Share Pages at all (a `robots.txt` file).

---

## 1. Which pages may be listed in search

| Page | Listed in search? |
|---|---|
| `/` (homepage) | **Yes** |
| `/privacy`, `/terms` | **Yes** |
| `/s/[id]` Share Pages, including personal links and shared sets | **No** |
| `/s/[id]/join` and `/join` | **No** |
| `/journal` and every signed-in screen (Entry Detail, From your friends, You, Sunsets with [Name], New sunset, the story screens) | **No** |
| `/sign-in`, `/reset-password`, the Welcome screen, and any other sign-in or account route | **No** |
| `/api/*` | **No** |

When Part 2 adds `/faq`, `/how-it-works` and `/about`, they become "Yes" too.

## 2. The `noindex` tag (keeps pages out of search results)

### 2.1 Make "No" the default for the whole app
- In the root layout's metadata (`apps/web/src/app/layout.tsx`), set `robots: { index: false, follow: false }`.
- On the public pages only (`/`, `/privacy`, `/terms`), override it with `robots: { index: true, follow: true }`.
- **Why this way round:** any screen added later stays out of search unless someone deliberately makes it public. Nobody has to remember to hide new screens.

### 2.2 Add a header on Share Pages too
- Send the response header `X-Robots-Tag: noindex, nofollow` for `/s/:path*` (in `next.config` `headers()`, or in middleware).
- This is a second layer: it works even if a page's metadata is ever missed, and it covers responses that aren't HTML pages (such as the join redirect).

### 2.3 Shared photos and voice recordings
- If photos and recordings on Share Pages are served through the app's own routes, add the same `X-Robots-Tag: noindex` header to those responses, so Google Images doesn't list the photos.
- If they're served straight from storage (for example signed links to a storage bucket), check whether the storage service lets you set that header. If not, note it for Louise; signed links that expire are already hard for search engines to keep.

### 2.4 Important: don't block Share Pages from Google in robots.txt
- A search engine has to open a page to see its `noindex` tag. If robots.txt blocks Googlebot or Bingbot from `/s/`, they never see the tag, and Google can still list the bare link (with no description) when it finds it on another site.
- So: **Googlebot and Bingbot may open Share Pages, and the `noindex` tag tells them not to list them.** Only AI crawlers are blocked in robots.txt (section 3).

## 3. robots.txt (keeps AI crawlers out of Share Pages)
Create `apps/web/src/app/robots.ts`. Next.js serves it at `sunsetsoul.app/robots.txt`.

**Why AI crawlers are blocked separately:** some AI companies' crawlers collect pages to train their models and don't follow `noindex` the way search engines do. Blocking them from `/s/` is the only reliable way to keep shared stories out.

### 3.1 Rules
**All crawlers:**
- Allow: `/`
- Disallow: `/api/`, `/journal`, `/join`

**These AI crawlers, also disallow `/s/`** (same rules as above, plus `/s/`):
`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`, `meta-externalagent`, `Amazonbot`

(`Google-Extended` and `Applebot-Extended` aren't separate crawlers. They're the names Google and Apple check for permission to use pages for AI. Listing them keeps Share Pages out of Google's and Apple's AI while leaving normal search alone.)

**Louise's decision:** AI tools may read the **public** pages (homepage, privacy, terms, and later the FAQ). Being quoted in AI answers is the goal for those pages. Only `/s/` is blocked for them.

### 3.2 Don't block link preview bots
Leave these out of every Disallow rule for `/s/`, or shared links lose their preview picture in texts and posts:
`facebookexternalhit`, `Facebot`, `Twitterbot`, `WhatsApp`, `Slackbot`, `LinkedInBot`, `TelegramBot`, `Discordbot`, and Apple's preview fetcher (iMessage).

### 3.3 Sitemap line
Leave out the `Sitemap:` line for now. Part 2 adds it along with `sitemap.xml`.

### 3.4 What the file should look like
Roughly (Next.js writes this from `robots.ts`):

```
User-agent: *
Allow: /
Disallow: /api/
Disallow: /journal
Disallow: /join

User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
User-agent: Bytespider
User-agent: meta-externalagent
User-agent: Amazonbot
Allow: /
Disallow: /api/
Disallow: /journal
Disallow: /join
Disallow: /s/
```

(A crawler follows only the group that names it, so the AI group repeats the general rules.)

## 4. What doesn't change
- **Link previews.** `noindex` doesn't affect the Open Graph image, title and description that iMessage, WhatsApp and Facebook show for a Share Page link.
- **Sharing.** Anyone with a link can still open the Share Page, react and add to the story. No sign-in is added.
- **The homepage.** It stays listed, with the title, description and link preview from the homepage spec.
- **Analytics.** No new events.

## 5. Checks (Steve)
1. **Share Page:** open any Share Page, view the page source, and confirm it contains `<meta name="robots" content="noindex, nofollow">`. Run `curl -I https://sunsetsoul.app/s/<id>` and confirm the `X-Robots-Tag: noindex, nofollow` header.
2. **Personal link and shared set:** same check on one of each.
3. **Signed-in screen and sign-in:** confirm `/journal` and `/sign-in` have the `noindex` tag.
4. **Public pages:** confirm `/`, `/privacy` and `/terms` do **not** have `noindex` (they should say `index, follow`, or have no robots tag).
5. **robots.txt:** open `sunsetsoul.app/robots.txt` and compare it with 3.4.
6. **Link preview:** text a Share Page link to yourself (iMessage) and confirm the photo preview still appears. Check one in WhatsApp or Facebook Messenger too.
7. **Already listed?** Search Google for `site:sunsetsoul.app/s/`. If anything shows up, tell Louise. Removing it uses Google Search Console's Removals tool (Search Console setup is planned for Part 2; do that step early if needed).

## 6. How Louise can check it herself (after Steve says it's done)
On a computer, in Chrome:
1. Open a Share Page from one of your own test sunsets.
2. Right-click anywhere on the page (not on the photo) and choose **View Page Source**. A new tab opens full of code.
3. Press **Ctrl+F** (Windows) or **Cmd+F** (Mac) and type `noindex`. It should be found once.
4. Go back to the homepage (`sunsetsoul.app`) and do the same. `noindex` should **not** be found.
5. Go to `sunsetsoul.app/robots.txt`. You should see a short text page that lists `GPTBot`, `ClaudeBot` and the others, with `Disallow: /s/` under them.
6. Text a Share Page link to yourself and check that the sunset photo still shows in the preview.

## Done when
- Every Share Page, personal link, shared set, join route, sign-in route and signed-in screen has the `noindex` tag, and Share Pages also send the `X-Robots-Tag` header.
- `/`, `/privacy` and `/terms` don't have `noindex`.
- `sunsetsoul.app/robots.txt` matches section 3.4.
- A texted Share Page link still shows its photo preview.
- `site:sunsetsoul.app/s/` in Google shows nothing (or Louise has been told what it shows).
