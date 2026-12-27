# Sunset Soul: Build Spec, Search and AI Answer Readiness (SEO and AEO)
**Status:** Part 1 merged (pull request #59) · **Part 2 ready for Steve** (FAQ copy final; AI training confirmed December 2) · **Date:** December 2, 2026 · **Decided by:** Louise (product), written with Claude
**For:** Steve, or Claude Code working in this repo
**Phase number:** Part 1 is a small release with or right after the homepage. Part 2 gets its own number in `app-strategy-phases.md` when it's ready.
**Companion docs:** Part 1 build spec (`sunset-soul-build-spec-private-pages-out-of-search.md`) · Homepage build spec (`sunset-soul-build-spec-homepage.md`) · FAQ page copy (`sunset-soul-faq-page.md`) · PRD 6.13 Public pages (`sunset-soul-prd.md`)
**Address:** the site moved to **www.sunsetsoulstories.com** on December 2, 2026 (from sunsetsoul.app). Do the address switch (Louise's checklist email, December 2) **before** building Part 2, so the sitemap, page addresses and structured data start on the final address.
**Designs:** FAQ page, phone and desktop, plus the new FAQ links: https://claude.ai/artifact/C31m53SBzi3KuF7RWCQ9CW
**Pictures in this repo:** [`design/screens/faq/`](design/screens/faq/). If a picture and this spec disagree, follow this spec and ask Louise.

| Phone | Desktop | Links to the FAQ |
|---|---|---|
| [01-faq-phone.jpg](design/screens/faq/01-faq-phone.jpg) | [02-faq-desktop.jpg](design/screens/faq/02-faq-desktop.jpg) | [03-faq-links.jpg](design/screens/faq/03-faq-links.jpg) |

## Why
Two kinds of tools send people to websites now:
- **Search engines** (Google, Bing) list pages in their results. This is **SEO**, search engine optimization.
- **AI answer tools** (ChatGPT, Perplexity, Google's AI answers, Claude) read pages and quote them in their answers. This is **AEO**, answer engine optimization. ChatGPT's web search draws on Bing, so Bing matters as much as Google.

Both can only use pages they're allowed to read, that load as plain text, and that answer a question clearly. Today `sunsetsoulstories.com` has one public page with very little text on it. This spec does three things:
1. **Keeps private things out of search** (Share Pages, Journal, sign-in).
2. **Adds the technical basics** so search engines and AI tools can read the public pages correctly.
3. **Adds one public page with real text to find: the FAQ, which starts with an About Sunset Soul section,** and links to it from the homepage, the Sign in screen and the You screen.

**One new page, decided November 30, updated December 1:** an earlier version of this spec had separate How it works and About pages. Louise chose one page instead: it starts with a short **About Sunset Soul** section with Louise and Steve's story and photo, then the questions (order changed December 1, so the story comes first). The homepage's three steps and the FAQ already cover how it works. The About section can become its own page later if there's more to say.

## Two parts, two deadlines
| Part | What | When |
|---|---|---|
| **Part 1** | Keep Share Pages and private screens out of search, and AI crawlers out of Share Pages. **Its own spec:** `sunset-soul-build-spec-private-pages-out-of-search.md` (merged, pull request #59) | **Before beta testers start sharing sunsets.** Ideally with the homepage release |
| **Part 2** | Everything else (sections 2 to 9 below) | Soon after the homepage is live, and after Part 1 (the FAQ says shared sunsets aren't listed in search). Not needed for beta recruiting, which uses links Louise sends directly |

---

# Part 1 · Keep private pages out of search (urgent)

**Moved to its own spec on November 30, 2026:** `sunset-soul-build-spec-private-pages-out-of-search.md`. It covers:
- Which pages may be listed in search (section 1 there)
- The `noindex` tag, made the default for the whole app, with the public pages switched on (section 2 there)
- The `X-Robots-Tag` header on Share Pages, photos and recordings (section 2 there)
- `robots.txt`, blocking AI crawlers from `/s/` while leaving link preview bots and search engines alone (section 3 there)
- Checks for Steve, and step-by-step checks Louise can do herself

(The Part 1 spec mentions `/how-it-works` and `/about` as future "Yes" pages. Only `/faq` is coming now; that line doesn't change anything Steve builds in Part 1.)

## 1. Which pages search engines may list (summary)
The full table is in the Part 1 spec. Part 2 adds one page to the "Yes" list:

| Page | Listed in search? |
|---|---|
| `/`, `/privacy`, `/terms` | **Yes** (Part 1) |
| `/faq` (new, section 6) | **Yes** (Part 2: switch it to `index: true`, since Part 1 makes "No" the default) |
| Share Pages, join routes, sign-in routes, Journal and every signed-in screen, `/api/*` | **No** (Part 1) |

---

# Part 2 · The basics, and a page worth finding

## 2. robots.txt: add the sitemap line
Part 1 creates `apps/web/src/app/robots.ts` with all the crawler rules (section 3 of the Part 1 spec). Part 2 changes only one thing:
- Add the line `Sitemap: https://www.sunsetsoulstories.com/sitemap.xml`.

Keep everything else as Part 1 set it, including `Disallow: /s/` for AI crawlers.

## 3. sitemap.xml (the list of public pages)
Create `apps/web/src/app/sitemap.ts`. List only the "Yes" pages from section 1: `/`, `/faq`, `/privacy`, `/terms`. Set `lastModified` to when each page's text last changed (not today's date on every build). Never list Share Pages.

## 4. Titles, descriptions and addresses for each public page
- Set `metadataBase: new URL("https://www.sunsetsoulstories.com")` in the root layout.
- Each public page gets its own title, description and **canonical address** (`alternates: { canonical: "/faq" }`), so Google treats `www.sunsetsoulstories.com/?utm_source=text` and `www.sunsetsoulstories.com/` as the same page. This matters because Louise's beta links carry UTM tags.
- Use `https://www.sunsetsoulstories.com` (with `www`) as the one main address in everything machines read: canonical addresses, the sitemap, structured data, Open Graph. `sunsetsoulstories.com` and every old `sunsetsoul.app` address redirect to it permanently (301) in one hop (part of the address switch). In words people read (the FAQ, emails, posts), write just `sunsetsoulstories.com`.
- The FAQ also gets Open Graph and Twitter card tags (copy the homepage pattern; the homepage image can be reused).

| Page | Title | Description |
|---|---|---|
| `/` | Sunset Soul · Keep your sunsets and the stories behind them | Save a sunset you love, tell the story in your own words or voice, and share it with the people who matter. (unchanged from the homepage spec) |
| `/faq` | About Sunset Soul and FAQ · Keeping and sharing your sunsets | Meet Louise and Steve, who created Sunset Soul, and find answers about keeping your sunset photos with the stories behind them and sharing them with family and friends. |

## 5. Structured data (labels for machines)
Hidden JSON-LD blocks (`<script type="application/ld+json">`) that tell search engines and AI tools what each page is. Put them in the server-rendered page, not added later by JavaScript.

| Page | Types | What goes in it |
|---|---|---|
| `/` | `Organization` | name "Sunset Soul", url, logo (`/logo.png`, square, at least 512 × 512), `email: "hello@sunsetsoulstories.com"`, `founder`: two `Person` entries, "Louise" (product management) and "Steve" (data science), first names only, matching the About section; `sameAs` for any social accounts Louise sets up (leave empty for now) |
| `/` | `WebSite` | name, url |
| `/` | `WebApplication` | name, url, description (homepage description), `applicationCategory: "LifestyleApplication"`, `operatingSystem: "Any web browser"`, `offers: { price: "0", priceCurrency: "USD" }` |
| `/faq` | `FAQPage` | every question and answer from the FAQ, word for word as shown on the page (not the italic team notes, and not the About section, which isn't a question) |

**Never add** ratings or reviews (`AggregateRating`, `Review`) until there are real public reviews to point to. Made-up ratings break Google's rules and can get the whole site penalized.

Note: since 2023 Google shows FAQ dropdowns in its results only for government and health sites, so the FAQ markup won't change how Sunset Soul looks in Google. It's still worth adding, because Bing and AI tools read it as a clean list of questions and answers.

Check both pages with Google's **Rich Results Test** and the **Schema Markup Validator** (validator.schema.org).

## 6. The FAQ page (`/faq`)
- **Look:** follow the designs (link at the top of this spec). The homepage's style: always dark, the same header (logo, Sign in) and footer, design system tokens, Fraunces headings, Atkinson Hyperlegible text at 18px or larger, nothing under 15px, everything tappable at least 48px tall. Server-rendered, signed-in or not (don't redirect signed-in people away from it, unlike `/`). Set `robots: { index: true, follow: true }` (section 1). If a picture and this spec disagree, follow this spec and ask Louise.
- **Copy:** `sunset-soul-faq-page.md`, word for word. Notes in *italics* in that doc are for the team and don't go on the page.
- **Order:** the **About Sunset Soul** section first (anchor `#about`), then **Questions about Sunset Soul** (anchor `#questions`) with its intro line and a short **Jump to** list, then the questions, one **Start your own Journal** button (`/join?from=faq`), then the footer.
- **Jump to:** a short list of links to the five groups (The basics · Getting started · Telling your story · Sharing with family and friends · Privacy and safety), under the questions' intro line. It saves scrolling on phones, where the page is long. Plain text links with anchors (`#basics`, `#getting-started`, `#your-story`, `#sharing`, `#privacy`), at least 48px tall each.
- **Headings:** one H1, **About Sunset Soul**; an H2 **Questions about Sunset Soul**; an H2 for each group of questions; an H3 for each question. Keep the order.
- **About Sunset Soul section:** the top of the page, in the cream section style from the homepage's three steps, as in the designs. Three short paragraphs; keep the paragraph breaks. Give it the anchor `id="about"`. Louise and Steve's photo (`about-louise-steve.jpg`, square, already cropped; use this file, not the original) beside the story on desktop and above it on phones, rounded corners like the homepage's example card, alt text "Louise and Steve sitting on a rocky overlook at sunset, raising glasses, with mountains and a golden sun behind them." The photo is already in this repo at [`design/screens/faq/about-louise-steve.jpg`](design/screens/faq/about-louise-steve.jpg) (768 × 768); put a web copy in `apps/web/public/` (for example `about-louise-steve.jpg`).
- **"Who created Sunset Soul?"** (in The basics) links to `#about`.
- **Answers must be in the page's HTML from the start.** Show all answers open, no dropdowns. If dropdowns are ever added, use the native `<details>` and `<summary>` elements, which keep the answer text in the page. **Don't** load answers with JavaScript after a tap; search engines and AI tools may never see them.
- Each question gets an anchor (`/faq#do-i-need-to-download-an-app`) so Louise can link to one answer.
- **Footer, every public page:** add **FAQ** (`/faq#questions`) and **About** (`/faq#about`) before Privacy, Terms and Feedback. The header stays as it is (logo and Sign in, no menu); the logo goes to the homepage. Share Page footer: no change. **App screens (changed December 26, 2026):** the small links at the bottom become **Home page · FAQ · Privacy · Terms**. On the FAQ page, signed-in people see **Your Journal** in the header in place of Sign in.

### 6.1 Links to the FAQ from other screens (PRD 6.13c)
Footers are easy to miss, so the FAQ is also linked where people's questions come up. All are **text links, not buttons**, so each screen keeps its one main button.

| Where | What | Goes to |
|---|---|---|
| **Homepage**, closing section | A quiet line under **Free during beta. Nothing to download.**: **"Have questions? Read the FAQ."** ("Read the FAQ" is the underlined link) | `/faq` |
| **Sign in screen** | A small text link under the form, above the copyright line: **"Questions? Read the FAQ"** | `/faq` |
| **You screen** | A **Questions and help** row, under the Invite a friend card and above Sign out, with a small question-mark line icon and a chevron, same style as the other rows | `/faq` |
| **You screen** (added December 26, 2026) | An **About Sunset Soul** row just above Questions and help, in the same card (picture L1) | The homepage (homepage spec, section 1) |

- Not on the Share Page: it stays focused on the sunset, the reactions and Send.
- Opening the FAQ from Sign in or You uses the same tab; the browser's back button returns.
- **Analytics:** `faq_link_tapped` with `where`: `home_closing`, `sign_in` or `you_screen`.

## 7. Plain-text and speed rules for public pages
- Real text, never text inside images (headlines, steps, answers).
- Every photo has alt text that describes it ("A golden sunset over the ocean, seen through garden branches in Carlsbad, California").
- One H1 per page; headings in order (H2 under H1, H3 under H2).
- Pages work with JavaScript turned off (all text visible). The live sunset line on the homepage can stay JavaScript-only.
- **Speed:** check `/` and `/faq` in **PageSpeed Insights** (pagespeed.web.dev) on mobile. Aim for green on all three Core Web Vitals (loading, responsiveness, layout shift). The homepage spec's photo and font rules cover most of this. The About photo is near the top of the page, so it loads right away (sized for the screen, as for the homepage photo); everything below can load lazily.

## 8. Tracking visits from search and AI tools
- `home_viewed` already records `referrer_host` (homepage spec, section 5). Add a `page_viewed` event with `path` and `referrer_host` for `/faq`, anonymous and skipping bots, the same way.
- In PostHog, a saved view for Louise: visits grouped by `referrer_host`, with search engines (google.com, bing.com, duckduckgo.com) and AI tools (chatgpt.com, perplexity.ai, gemini.google.com, claude.ai, copilot.microsoft.com) shown separately. That's how she'll see whether AI tools start sending people.
- Sign-ups from the FAQ are counted by `/join?from=faq`. Taps on the FAQ links: `faq_link_tapped` (section 6.1).

## 9. Search Console and Bing Webmaster Tools (one-time setup)
Free tools that show which searches find the site and flag any problems. **Steve adds a DNS record; Louise owns the accounts.** If the Part 1 check finds a Share Page already listed in Google, do steps 1 and 2 early and use Search Console's **Removals** tool.
1. **Louise** signs in to **Google Search Console** (search.google.com/search-console) with the Google account she wants to own it, chooses **Domain**, and types `sunsetsoulstories.com` (a Domain property covers both the www and plain addresses). Google shows a TXT record.
2. **Steve** adds that TXT record at the domain's DNS provider. Louise clicks **Verify**.
3. In Search Console: **Sitemaps** → enter `sitemap.xml` → **Submit**.
4. **Louise** signs in to **Bing Webmaster Tools** (bing.com/webmasters) and chooses **Import from Google Search Console**. This copies the site and sitemap in one step, with no second DNS record.
5. Two weeks later, check **Pages** in Search Console: the "Yes" pages are listed, and no Share Page or Journal page is.

## 10. Not doing (and why)
- **Separate How it works and About pages,** for now (see "One new page" above).
- **llms.txt.** A file some people recommend for AI tools. A 2026 study of 137,000 sites found almost no crawler ever asks for it. Revisit if that changes.
- **Ratings, reviews or testimonials in structured data** until they're real (section 5).
- **Keyword-stuffed text or hidden text.** Search engines penalize it.
- **Listing Share Pages, even with the owner's permission.** Not for now. If people later want a public version of a sunset, that's the Live Map (Phase 6).

## 11. Later (not in this release)
- **Sunset times pages** ("Sunset time today in Carlsbad, California"). Lots of people search for this every day. The homepage's live sunset line already does the calculation (`suncalc` and the place list). A page for each of the ~40 places, with tonight's sunset and sunrise times and a **Start your own Journal** button, could bring steady search visits. Design it once the FAQ shows how much search traffic comes in.
- **Best sunset spots guides** (for example "Best places to watch the sunset in San Diego"), which could later feed the Sunset Bucket List's suggestions (Later List, Release C).
- **A separate About page** with the longer story behind Sunset Soul, if the About section outgrows the FAQ page.
- **Off-site mentions:** articles, app roundups, community posts. These matter a lot for AI answers. This is Louise's marketing work, not a build task.

## Done when
**Part 1:** see "Done when" in `sunset-soul-build-spec-private-pages-out-of-search.md`.

**Part 2**
- `www.sunsetsoulstories.com/robots.txt` has the sitemap line, and `www.sunsetsoulstories.com/sitemap.xml` loads and matches section 3.
- `/faq` is live, listed (no `noindex`), matches the designs on phones and desktop, readable with JavaScript off, with its title, description and canonical address.
- The Jump to links, the footer's **FAQ** and **About** links and the "Who created Sunset Soul?" answer all go to the right place on the page.
- The About Sunset Soul section is at the top of `/faq`, in the cream style, with the photo, and the questions follow it.
- The homepage, Sign in and You screen each show their FAQ link (section 6.1), and taps show up in PostHog as `faq_link_tapped`.
- Structured data passes the Rich Results Test and the Schema Markup Validator on `/` and `/faq`.
- PageSpeed Insights shows green Core Web Vitals on mobile for `/` and `/faq`.
- Search Console and Bing Webmaster Tools are verified, and the sitemap is submitted.
- PostHog shows `page_viewed` events for `/faq` with `referrer_host`, and Louise's saved view separates search engines and AI tools.

## Before Part 2 ships
1. **Steve:** finish the address switch to www.sunsetsoulstories.com first. The contact email is hello@sunsetsoulstories.com, forwarded to Louise's inbox with Cloudflare Email Routing on sunsetsoulstories.com. Keep hello@sunsetsoul.app forwarding there too, so older messages and links still reach her.
2. ~~**Steve:** confirm the AI training sentence in the FAQ.~~ Done, December 2.
3. **Louise (optional):** any social accounts to list in the `Organization` markup (none is fine).

Settled: price after beta isn't decided, so the FAQ says only "free during beta"; the address is www.sunsetsoulstories.com and the contact address hello@sunsetsoulstories.com (December 2); one new page (the FAQ, starting with an About section) instead of three; the About section and photo from Louise, first names only (December 1); FAQ links on the homepage, Sign in and You screens, not the Share Page (December 1).
