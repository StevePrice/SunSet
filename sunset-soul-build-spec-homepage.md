# Sunset Soul — Build Spec: Homepage (replaces "Coming soon")
**Status:** Ready for Steve · **Date:** November 29, 2026 · **Decided by:** Louise (product), designed with Claude
**For:** Steve, or Claude Code working in this repo
**Phase number:** a small release before beta recruiting. Please give it a number in `app-strategy-phases.md`.

> **Address update, December 2, 2026:** the site moved from sunsetsoul.app to **www.sunsetsoulstories.com** (old addresses redirect). Wherever this spec says `sunsetsoul.app`, read `www.sunsetsoulstories.com`.

## This needs to be the home screen
**This page replaces the "Coming soon" page at `sunsetsoul.app/`** (`apps/web/src/app/page.tsx`). It is the first thing beta testers see when Louise texts or emails them the link, so it needs to be live, with tracking working, **before beta recruiting starts.**

**Goal:** turn first-time visitors into beta users. The page shows what Sunset Soul is, how it works, and gets people to **Start your own Journal**.

**Designs:** https://claude.ai/artifact/BL4wQmKSV6oSYmnhvZmtc1 (phone, desktop, and the link preview image)
**Screen pictures in this repo:** [`design/screens/homepage/`](design/screens/homepage/)

| Phone | Desktop | Link preview |
|---|---|---|
| [01-homepage-phone.jpg](design/screens/homepage/01-homepage-phone.jpg) | [02-homepage-desktop.jpg](design/screens/homepage/02-homepage-desktop.jpg) | [03-link-preview.jpg](design/screens/homepage/03-link-preview.jpg) |

If a picture and this spec disagree, follow this spec and ask Louise.

---

## 1. Rules for the whole page
- **Anyone can see it without signing in.**
- **Signed-in people go straight to their Journal** (redirect `/` to `/journal` when there's a session). The homepage is for new visitors.
- **Signed-in people can still open it from the app (added December 26, 2026).** **About Sunset Soul** on the You screen and **Home page** at the bottom of the app's screens open the homepage without that redirect (for example `/?from=app`, or a separate route). Signed-in people then see **Your Journal** in the header in place of Sign in, and **Go to your Journal** in place of both Start your own Journal buttons, without the line "Free during beta. Nothing to download." Don't count these visits as `home_viewed`. Pictures: L1 and L2 in `design/screens/`.
- **Keep the "account deleted" message** from today's page: after You → Delete my account (`/?deleted=1`), show "Your account and all your sunsets have been deleted." at the top, as now.
- **Always dark** (Twilight Navy page, one cream section). The homepage doesn't switch to light mode with the phone's setting.
- Build from the design system tokens and components already in `apps/web` (`ButtonLink` with `variant="action"`, `Logo`, Fraunces for headings, Atkinson Hyperlegible for everything else). Ocean blue is the only button color. Apricot and peach blush don't appear on this page.
- Phone first. Under about 900px wide, use the phone layout (one column). Wider, use the desktop layout (two columns in the hero).
- Body text at least 18px, nothing under 15px, everything tappable at least 48px tall, text grows with the browser's text size. No drop shadows, no emoji.

## 2. The page, top to bottom (exact wording)

### 2.1 Header
- Logo on the left (horizontal logo for dark backgrounds, about 34px tall on phones, 42px on desktop).
- **Sign in** link on the right, underlined, goes to `/sign-in`.
- A thin divider line (`divider`) under the header. No menu.

### 2.2 Hero
| Part | Text |
|---|---|
| Headline (Fraunces, 40px phone / 64px desktop) | Keep your sunsets and the stories behind them. |
| Line under it | Save a sunset you love, tell the story in your own words or voice, and share it with the people who matter. |
| Main button | **Start your own Journal** |
| Under the button (`ink-muted`, small) | Free during beta. Nothing to download. |
| Live line (see 2.3) | Right now, the sun is setting over **Lisbon, Portugal**. |

**Example entry card** (desktop: to the right of the words; phone: below the button):
- A cream card (`#FFF9F2`, rounded 28px desktop / 24px phone) with the photo inset at the top (rounded corners), then:
- Title (Fraunces): **One more moment together**
- Place (`ink-muted`, light-mode value): Carlsbad, California
- Story (Fraunces, story size): "We stopped on our evening walk, just long enough to watch the last of the light fall over the ocean."
- **Photo:** the Carlsbad ocean sunset from the design system's sample photos (the golden ocean sunset through garden branches), saved here as [`design/screens/homepage/hero-photo-ocean-sunset.jpg`](design/screens/homepage/hero-photo-ocean-sunset.jpg); Louise may swap in another real Carlsbad ocean photo later. Real photos only, never stock.
- **No voice play button for now.** Louise decided to leave it out until there's a real recording. Don't add a play button that doesn't play.

### 2.3 The live line
- One quiet line with the small sunset line icon: "Right now, the sun is setting over **[place]**."
- The page works out, from the current time, a well-known place where the sun is setting right now. Suggested approach: a short list of about 40 recognizable places (coastal cities and landmarks around the world, including Carlsbad, California) with their latitude and longitude, and a small sun-position calculation (for example the `suncalc` package) to pick the place where the sun is closest to setting. Refresh it every minute or so.
- No user data, no server call needed. If nothing is close to sunset (shouldn't happen with enough places), hide the line.
- Plain text change, no animation. Don't announce every change to screen readers (`aria-live="off"`).

### 2.4 Three steps (cream section)
Cream background (`#FFF9F2`), navy text. Centered heading, then three steps (three columns on desktop, stacked on phones). Each step: a round light-blue circle (Mist, `#E6ECF8`) with a navy line icon, a Fraunces title, one line of text in story navy (`#24305A`).

| Heading | Three simple steps. A memory to keep. |
|---|---|

| Icon | Title | Text |
|---|---|---|
| Camera | Add a sunset | Choose one from your photos, or take one while you're watching. |
| Microphone | Add your story | Type it, or tell it in your own voice. We'll write it down for you. |
| Heart | Share it with someone you love | They can react and add to the story. No app needed. |

### 2.5 Closing section (navy, centered)
| Part | Text |
|---|---|
| Heading | Have a sunset photo you love? |
| Line | Start with one you already have. Keep it private, or share it with someone special. |
| Button | **Start your own Journal** |
| Under the button | Free during beta. Nothing to download. |

### 2.6 Footer
- Thin divider on top. Copyright on the left on desktop ("© 2026 Sunset Soul"), links on the right: **Privacy** (`/privacy`), **Terms** (`/terms`), **Feedback** (a `mailto:` address or form Louise chooses). On phones, links centered with the copyright under them.

## 3. Where the buttons go
- Both **Start your own Journal** buttons go to a new route, **`/join`**, which counts the tap and then redirects to the existing sign-up screen, **`/sign-in?mode=sign-up`**. Copy the pattern in `app/s/[id]/join/route.ts`: skip bots with `isBot`, track, set `REF_COOKIE` to `home` for a day, redirect. Pass which button was tapped: `/join?from=hero` and `/join?from=closing`.
- **Sign in** goes to `/sign-in`.

## 4. Link preview (when the link is texted or posted)
- Image: [`design/screens/homepage/03-link-preview.jpg`](design/screens/homepage/03-link-preview.jpg), 1200 × 630: the ocean photo with the logo-and-wordmark chip in the top-left corner (same style as share cards). Put a copy in `apps/web/public/` (for example `og-home.jpg`).
- Set in the page's metadata (Open Graph and Twitter card, `summary_large_image`):
  - **Title:** Sunset Soul · Keep your sunsets and the stories behind them
  - **Description:** Save a sunset you love, tell the story in your own words or voice, and share it with the people who matter.
  - **URL:** https://sunsetsoul.app
- Check it by texting the link to yourself (iMessage) before recruiting starts.

## 5. Tracking (PostHog) — must work before recruiting starts
Use the existing server-side `track()` in `lib/analytics.ts`. New events go in the `AnalyticsEvent` list.

| Event | When | Properties |
|---|---|---|
| `home_viewed` (new) | Homepage loads (not bots, not signed-in redirects). Anonymous, like `share_page_viewed`. | `utm_source`, `utm_medium`, `utm_campaign` (from the URL, if present), `referrer_host` |
| `home_signup_tapped` (new) | A Start your own Journal button is tapped (the `/join` route) | `from`: `hero` or `closing`, plus the same UTM values |
| `signed_up` (existing) | Account created | Keep `from_share`. Add `from_home` (true when `REF_COOKIE` is `home`) and the UTM values |

- **Campaign links:** Louise will send links like `sunsetsoul.app/?utm_source=text&utm_campaign=beta-wave-1`. On the homepage, save the UTM values in a cookie for a day so they can be attached to `home_signup_tapped` and `signed_up`.
- **Unique visitors:** use the existing visitor cookie (or set one) as the anonymous id so PostHog can count unique visitors, not just page loads.
- **The funnel Louise wants to see in PostHog:** `home_viewed` → `home_signup_tapped` → `signed_up` (from_home), broken down by `utm_campaign`.
- **Test it before recruiting:** visit with a test UTM link, tap the button, create a test account, and confirm all three events show up in PostHog with the right properties. Then delete the test account.

## 6. Speed
- The hero photo loads right away; everything else can load lazily.
- Serve the photo in modern formats at the sizes needed (Next.js `Image`, or a resized WebP), not the full original.
- Load fonts the same way the app already does.

## 7. Not on this page
Pricing, testimonials, app store buttons, a public feed, rarity levels or scores, the voice play button, or anything not built yet.

## Done when
- `sunsetsoul.app/` shows this page instead of "Coming soon", on phones and desktop, matching the pictures.
- A signed-in person who opens `/` lands in their Journal, and one who taps About Sunset Soul or Home page in the app sees the homepage, with Your Journal to get back.
- Start your own Journal opens the sign-up screen; Sign in opens the sign-in screen.
- Texting the link shows the ocean photo preview with the title and description above.
- The live line shows a real place where the sun is setting now.
- In PostHog, a test visit with a UTM link shows `home_viewed`, `home_signup_tapped` and `signed_up` (with `from_home` and the UTM values).
