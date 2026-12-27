# Sunset Soul — Product Requirements Document (PRD)
**Status:** Draft — MVP scope
**Last updated:** December 26, 2026 (new **6.14 Explore**, sunsets people choose to post, comes before the globe in 6.7; **reactions become emoji with words** and the page says to tap them; **people are told when someone responds**; changes in 6.5, 6.7, 6.9a, 6.9b, 6.10, 7 and 9; full detail in `sunset-soul-plan-explore.md`; designs: Journey K. **The homepage and FAQ can be reached from inside the app**: 6.13a, 6.13c; designs: Journey L. Also **Share sends only the link**: a friend who got a sunset by text received two pictures, the Stories picture and the link preview, and only the link opened the Share Page; now Share sends one link with a short message, and the Stories picture waits for the phone app; changes in 6.6, 6.9c and 7; designs: Journey J). Previously December 5, 2026 (**friends react first and give their name at Send**: on the Share Page the reactions, the reply box and the mic work as soon as the page opens, and the first-name box sits just above Send instead of blocking the page; changes in 6.9a, 6.9b, 6.10e and 7; designs: Journey I). Previously December 2, 2026 (the web address moves to **sunsetsoulstories.com**, main address www.sunsetsoulstories.com; old sunsetsoul.app links redirect). Previously December 1, 2026 (new **6.13 Public pages**: the homepage and a new **FAQ page with an About Sunset Soul section**, the two pages anyone can see without signing in; a **Questions and help** row on the You screen and small FAQ links on the homepage and the Sign in screen; changes in 6.13, 7 and 9). Previously November 30, 2026 (**rarity levels replace the score number**, agreed with Steve: four levels, **Everyday · Special · Extraordinary · Once in a Lifetime**; the photo's four scores set the starting level and the owner's story can move it up one for a meaningful moment; full detail in `sunset-soul-prd-rarity-levels.md`; changes in 1, 3, 5, 6.3, 6.4, 6.4a, 6.4b, 6.5, 6.7, 6.9b, 6.10, 7, 8 and 9). Previously November 29, 2026 (new **6.12 Inviting friends to start their own sunset Journal**: the Share Page link now reads **"Start your own sunset Journal"** with the line **"Keep your sunsets and the stories behind them."**; share images carry the Sunset Soul name with the logo; an **Invite a friend** row on the You screen and a one-time invite card on From your friends. Also new **6.11 Sunrises**: each entry is labeled Sunrise or Sunset from the photo's time and place, with a Sunset | Sunrise switch on New sunset; **no sunrise filter for now** (moved to the Later List); **"Pure sunset" renamed "Pure sky"**; scoring (6.4, 6.4a, 6.4b), the AI title and the safety check accept sunrises; the Share Page and email say "sunrise" for sunrises). Previously November 28, 2026 (6.9a: shorter Share Page, one-row reactions, one reply box with a mic; 6.10f: "Share my story" choice cards replace the Include my voice switch, With my voice chosen to start; 6.10d: shared sets include the voice). Previously November 24, 2026 (6.3: place details for the future Sunset Map, mostly already saved by the app; see "Your Sunset Map" in `sunset-soul-later-list.md`. Wording: friends now **"Add to the story"**, replacing "side of the story" and "memory"). Previously November 22, 2026 (added 6.10 Sunsets Together and the November 22 wording decisions; see `sunset-soul-build-spec-sunsets-together.md`) and November 8, 2026 (MVP flow fixes; see `sunset-soul-build-spec-flow-fixes.md`)
**Companion docs:** Sunset Soul – Concept & Strategy (sunset-soul-concept.md) · Rarity Levels PRD (sunset-soul-prd-rarity-levels.md) · Build Spec, Phase 4e flow fixes (sunset-soul-build-spec-flow-fixes.md) · Build Spec, Phase 4f Sunsets Together (sunset-soul-build-spec-sunsets-together.md) · Later List (sunset-soul-later-list.md) · Public pages: Build Spec, Homepage (sunset-soul-build-spec-homepage.md) · FAQ page copy (sunset-soul-faq-page.md) · Build Spec, Search and AI answer readiness (sunset-soul-build-spec-seo-aeo.md) · Build Spec, Keep private pages out of search (sunset-soul-build-spec-private-pages-out-of-search.md)

---

## 1. Overview

Sunset Soul is a mobile app that lets everyday people capture a sunset as a personal memory, attach the story behind it, see how rare it was (an automatic rarity level that the story can raise), and share it with a small circle of friends and/or post it to a live global map.

This document defines the requirements for the **MVP** — the smallest version of the product needed to test whether people will repeatedly capture and keep meaningful sunset memories.

## 2. Goals

- Validate that users will capture sunsets as a recurring personal habit (the core hypothesis)
- Validate that users are motivated to share a captured sunset with friends
- Test the learning that people like to be in their sunset photos, and that photos with people are shared more (see 6.10)
- Establish the foundation of the scoring algorithm and live map for future iteration
- Ship a lean, buildable v1 — defer anything that depends on a large existing user base

## 3. Success Metrics (draft — refine before build)

- % of new users who save a second journal entry within 7 days (repeat-use signal)
- % of saved entries that include a story/caption (engagement with the "memory" feature)
- % of saved entries that are shared out to a friend circle
- % of shared entries that receive at least one friend reaction
- % of Share Page visitors who tap "Start your own sunset Journal" (growth signal)
- **Invitations (6.12):** how many invites users send (You screen row and the one-time card) and how many people sign up from them
- % of saved entries also posted to the live map
- Average entries saved per active user per week
- **Sunsets Together (6.10):**
  - Share rate and reaction rate for photos **with people vs. without** (the main test)
  - % of photos with people where the user adds names
  - Use of the With people filter and of Sunsets with [Name]
  - % of shares that include the user's voice
  - % of shared sunsets where a friend adds to the story (typed or spoken)
  - "Start your own sunset Journal" rate for people named in a photo vs. other friends
- **Rarity levels (6.4):** how often people open Score details and "How levels work", the share of sunsets at each level, how often a story moves a sunset up, use of "Was this a special moment?" and "Show my best" (full list in the Rarity Levels PRD, section 6)
- **Sunrises (6.11):**
  - % of saved entries that are sunrises, and % of users who save at least one
  - How often people change the automatic Sunrise/Sunset label (tells us whether the rule works)
  - Together these tell us whether enough people save sunrises to add a sunrise filter later (Later List)

## 4. Target User

Everyday people who are moved by beautiful, fleeting moments — not photographers. People who want a simple, low-pressure way to hold onto a sunset memory and occasionally share a genuinely good story behind one.

## 5. User Stories

- As a user, I want to save a photo of a sunset I just saw, so that I can keep it as a memory.
- As a user, I want to add a short story or caption to a sunset, so that the memory means more than just the photo.
- As a user, I want to see how rare my sunset was, and have the moments that mattered to me count, so the level feels like mine (6.4).
- As a user, I want to know why my sunset got its level (the sky, and the moment if there was one), so it feels meaningful rather than random.
- As a user, I want to look back through my past sunsets in one place, so that I can revisit memories over time.
- As a user, I want to share a sunset (photo + title + story) with a few friends outside the app, so that I can show them a moment that mattered to me.
- As a user, I want to see how my friends reacted to a sunset I shared, so that I know it meant something to them too.
- As a friend who received a shared sunset, I want to react with a simple tap without downloading an app, so that I can respond quickly and warmly.
- As a user, I want to optionally post my sunset to a public map, so that others around the world can see it.
- As a user, I want my journal and shared history to persist across devices, so that I don't lose my memories.
- **Sunsets Together (6.10):**
  - As a user, I want to note who is in a sunset photo, so the memory includes the people I was with.
  - As a user, I want to see every sunset I've shared with one person, and send them the whole set, so we can relive them together.
  - As a user, I want friends to hear my story in my own voice, if I choose, so the share feels personal.
  - As a friend who received a sunset, I want to add to the story by typing or speaking, so it holds both of our words.
  - As a friend who is in the photo, I want the Share Page to tell me I'm in it and let me say "I was there!"
- **Sunrises (6.11):**
  - As a user who sometimes watches the sun come up, I want to keep my sunrises in my Journal too, labeled as sunrises.

## 6. Functional Requirements

### 6.1 Account / Login
- User can create an account and log in (method TBD — email, phone, or social login)
- User provides a first name once, on a **Welcome** screen after the first sign-in ("Welcome to Sunset Soul" · "Your sunsets, your stories, shared with family and friends." · "What's your first name?"). It appears on the Share Page ("Louise shared a sunset with you") and can be changed on the You (account) screen. Accounts created by email link have no name until they give one here.
- Journal entries and post history are tied to the account and persist across devices/reinstalls

### 6.2 Capture
- User can take a photo directly in-app (camera access) or select an existing photo from their device gallery
- **Choose from your photos** is the first choice and **Take a photo** the second (decided November 22): most people use the phone's own camera at sunset (fast, several shots, kept in their photo library) and add the best shot later.
- **Photos taken in the app are saved in the Journal** (MVP). Sunset Soul is a web app for now, which can't save to the phone's photo library on its own, and asking after every photo would slow people down, so there is no extra step. Automatic saving to the phone's photos comes with a native app (Later List).
- After capture/selection, user is taken to an entry creation screen

### 6.3 Journal Entry Creation
- Each entry gets a short title suggested by AI, based on the photo and the story if one was added (e.g., "Standing like sticks"). The user can edit it. The AI is told whether the entry is a sunrise or a sunset, so the title fits (6.11e).
- If the AI is unavailable, the user can type a title, or the title is filled in once the AI is available. Saving is never blocked.
- After choosing a photo, the New sunset screen shows the photo, date taken and place (each with **Change**), the **Sunset | Sunrise** switch (6.11b), an **Add your story** button (main) and a **Save for now** link. There is no story box on this screen.
- **Add your story** saves the entry first, then opens **The story behind this moment**: a typing box first (hint: "Where were you, and what made you stop to take this?"), **Need ideas?** (story ideas for this photo, closed until tapped; they fit a sunrise when the entry is one, 6.11e), and below it **Rather talk than type?** (voice; see the Story Capture PRD). A story is never required.
- User can optionally tag a general location (auto-detected via device location, editable/removable by user)
- **Place details for the future Sunset Map (noted November 24, 2026; already mostly in place):**
  - The app already saves each entry's **map location** and a **place name** ("Town, State" from the app's own town list, or a name the user types).
  - The **state and country can always be looked up from the location**, using the app's town list, so older entries will work with the future **Your Sunset Map** (sunset and place counts, places grouped by state and country, trips). No new building is needed for the MVP. See "Your Sunset Map" in the Later List.
  - Keep saving the location even when the user types their own place name, so the state and country can still be found.
  - The location is private to the owner. It is never shown on the Share Page, share images or the public map (the public map uses a general area, see 6.7).
  - **Questions for Steve (later, not before launch):** how named spots such as parks, beaches and landmarks ("Torrey Pines", "Sequoia National Park") get named, since the town list covers towns only; and whether the state and country should be stored on each entry or looked up when needed.
- If the AI sees people in the photo, the story screen offers "Who's in this one?" (see 6.10b)
- On save, the entry is scored automatically and gets its **starting level** from the photo (see 6.4), and is added to the user's Journal. When the owner saves or changes the story or names, a moment check can move the level up one (6.4).

### 6.4 Scoring Algorithm (MVP version)
- Every saved entry is automatically scored across four parameters:
  - **The Palette** — color diversity/saturation analysis
  - **The Reach** — proportion of frame showing sunrise or sunset color vs. neutral
  - **The Setting** — basic foreground/silhouette detection
  - **The Wow Factor** — the overall gut reaction to the photo, judged by an AI model that can see images (see 6.4a)
- Each parameter scored 1–10; composite score is a simple average
- **Sunrises are scored exactly like sunsets** (decided November 29, 2026; see 6.11). Wherever the scoring definitions here or in the Concept doc say "sunset", read "sunrise or sunset". The entry's Sunrise/Sunset label is sent to the AI with the photo.
- **Rarity levels replace the score number** (agreed November 30, 2026; full requirements in `sunset-soul-prd-rarity-levels.md`). The rule people see: **"Your photo sets the starting level. Your story can move it up one."**
  - **Four levels:** **Everyday** (no mark) · **Special** · **Extraordinary** · **Once in a Lifetime**, shown with the "Sunrise rays" mark (2, 3 or 4 rays) on an apricot fill.
  - **Starting (sky) level, at save:** the average of the four parts sets it: below 6.0 Everyday, 6.0–7.4 Special, 7.5–8.9 Extraordinary, 9.0 and up Once in a Lifetime (starting cut-offs, kept as settings; to be checked with the reference photos, 6.4b). **It never changes after save.** The same AI request also saves any photo clues of an occasion or special place (a wedding dress, a summit view), unused until a story arrives.
  - **Meaningful moment, when the owner saves or changes the story or names:** a small text check reads the story, the names and the saved photo clues. A milestone, rare time together, a special place or effort, someone remembered, or a story that says why it mattered moves the sunset **up one level** (never more). **People in a photo never count as a moment on their own.** No story, no step up.
  - **The person's own say:** "Was this a special moment?" (when no moment was found) opens "What made it special?"; what they write or say is added to the story and moves the level up one. A checkbox there, "It was once in a lifetime", lets them call it themselves, with a gentle yearly count and no limit.
  - **Never changed by friends:** reactions and what friends add to the story (6.10e) never trigger or feed the moment check. **Copies in a friend's Journal carry only the sky level** (Friends Become Users); the friend can add their own moment.
- **Where the level shows (MVP):** a short reveal on Entry Detail; a **level card** under the title and date (tappable badge, **Sky** line from the Wow reason, **Moment** line, "Was this a special moment?"); a small mark on Special-and-up sunsets in the Journal; a quiet **"Show my best"** link; numbers stay inside **Score details** on Entry Detail, seen only by the owner. **Everyday shows no mark.** Never on the Share Page, share images or From your friends in the MVP. Levels are explained the first time a sunset reaches Special (and in "How levels work" from Score details), not with a card on the first sunset.
- The four scores are calculated once when the entry is saved and stored with the entry; they do not change each time the entry is viewed
- Scoring model is explicitly a simplified v1 — not the final trained/weighted version
- Full definitions and anchor points are in the Concept doc (Sunset Scoring Algorithm)

### 6.4a The Wow Factor
**Definition:** Wow is what someone says when they see an incredible photo. The Wow Factor scores the reaction a typical person would have on first seeing the photo, not a checklist of features.

**Anchor points:**

| Score | Reaction | Meaning |
|---|---|---|
| 1 | "Nice." | A pleasant, ordinary sunrise or sunset you'd scroll past |
| 3 | "Pretty." | Worth a second look |
| 5 | "Oh, that's beautiful." | You'd show it to the person next to you |
| 8 | "Wow." | You'd send it to friends; it stands out from most sunrises and sunsets |
| 10 | "Is that real?" | Stops you in your tracks; people ask if it's been edited |

**Wow drivers** (any one, done strongly, can produce a high score; they are not added together):
1. Intense light — the sky looks on fire or glowing from within
2. Drama and contrast — bright light against dark shapes, storm clouds, deep shadows
3. Something rare — sun rays, reflection, halo, green flash, unusual clouds
4. Something unexpected or unique — an element that makes this sky unlike any other
5. A phenomenal place or an icon seen in a new light — a world-famous landmark or extraordinary location transformed by the light of a sunrise or sunset (only when clearly recognizable, and shown in a fresh way, not a standard postcard view)
6. A sense of scale — vast landscapes, layered ridges, endless ocean

**Rules:**
- Judge the whole picture's impact, not individual parts.
- Avoid double counting with Palette (color) and Setting (foreground): color alone shouldn't drive a high Wow score.
- Never judge photography skill or image quality.
- **People in the photo:** never judge anyone's appearance, and a dark or backlit face never lowers a score. A silhouetted figure can add drama (driver 4), but having people in a photo doesn't raise the score by itself. A plain selfie with an ordinary sky scores like an ordinary sky.
- **Sunrise or sunset (6.11):** the AI is told which one it is. A photo is never scored higher or lower for being a sunrise. The reason line must fit: never "last light" or "going down" for a sunrise, never "first light" or "morning" for a sunset.

**Output:**
- A Wow score (1–10) and a **one-line reason** (about 15 words or fewer) explaining what makes the photo striking, shown as the **Sky** line in the level card on Entry Detail, under the title and date ("Scoring…" in its place until it arrives; 6.4). It is the part of the score people connect with. Example: *"Living trees standing among burned ones, glowing against the last light."* (a sunset; a sunrise might read *"Fog lifting off the lagoon as the first light turns it gold."*)
- The same request also returns **photo clues** of an occasion or special place (6.4), saved for the moment check; they never change the Wow score.
- The reason describes only what's visible. It never identifies people. It names a landmark only when it's clearly recognizable or the user has tagged the location.

**Failure handling:** if the AI is unavailable when an entry is saved, the entry is saved with the other three scores and the Wow Factor (and composite) is completed as soon as the AI is available. No entry is lost or blocked.

### 6.4b Scoring Calibration (pre-launch requirement)
- Before launch, the founders rate a reference set of 30–50 photos (ordinary to extraordinary) using the Wow anchor points: mostly sunsets, plus **5 to 8 sunrises**, so sunrise scoring and the sunrise wording of the reason line are tested (6.11).
- The reference set includes some photos with people (silhouettes, couples, groups, selfies), so the people rule in 6.4a is tested.
- The AI's Wow scores on the same photos must closely match the founders' ratings before launch; the AI's instructions are adjusted until they do.
- **Rarity levels (6.4):** while rating, also sort each photo into the level it deserves, to check the cut-offs, and include 10–15 moment cases (people with no story, a story that says why it mattered, a wedding photo with and without a story, a summit, a remembrance story); see the Rarity Levels PRD, section 8.
- The reference test is re-run after any change to the AI instructions or AI model.

### 6.5 Journal (Personal Archive)
- Two views, switched under the title: **Stories** (inset photo cards with date and place, title and the first three lines of the story) and **Photos** (two columns of square photos under month headings, photos only, with a count such as "15 sunsets", or "15 sunsets · 2 sunrises" for people who have saved sunrises (6.11c); labeled "All photos" until November 22). The Journal remembers the last view used.
- Under the switch, a filter: **All · With people · Pure sky** (see 6.10c). Sunrises and sunsets appear together in every choice; there is no sunrise filter for now (6.11d). The Journal opens on **Stories** with **All** selected, and the filter works in both views.
- **Only the level mark** is drawn on photos: a small round apricot mark with the Sunrise rays in the bottom-left corner of Special-and-up photos in the Photos view; in Stories, a small level pill under the date. Everyday shows nothing (6.4). A quiet **"Show my best"** link under the filter shows only Extraordinary and Once in a Lifetime sunsets.
- Shared entries show "Shared · [n] reactions" (see 6.9)
- Entries are private by default
- User can open an entry to view full detail: photo (full bleed), title, date and place (with "Sunrise" for sunrises, 6.11c), the level card (6.4), full story, the recording if spoken, names ("With Steve"), what friends added to the story, Share, the "See what friends sent" row, Score details (closed), Delete
- **Navigation:** a header with the logo and a **New sunset** button (camera icon) on the main screens, and a bottom bar with **Journal · You** (**Journal · Explore · You** once 6.14 is built). Hidden while saving a sunset or telling a story; never on the Share Page.

### 6.6 Sharing (Share-Out, MVP)
- **Share** is the main button on Entry Detail. In the MVP (web app) it creates the link if needed and opens the phone's share menu right away; the link settings (Copy link, place name, Stop sharing) live on the From your friends screen.
- **Sharing one sunset is the default.** Before the share menu opens, a short **Before you share** step appears only when it applies: **Who are you sending this to?** (if the photo has names, see 6.10g) and **Share my story** (with or without the voice, if the story was spoken, see 6.10f). If neither applies, the share menu opens right away. Sharing a set of sunsets with one person is a separate choice (6.10d).
- **Share sends only the link** (decided December 26, 2026). In the MVP (web app), the share menu gets the Share Page link and a short message, and **no picture**. The friend sees one message with one link preview (the photo with the Sunset Soul name, 1200 × 630, see the size table below), and tapping it opens the Share Page.
  - **Why:** Share used to attach the tall Stories picture as well, so a friend who got it by text saw two pictures of the same sunset. The Stories picture is only a picture (tapping it makes it bigger); only the link preview opens the Share Page, and nothing said which one to tap. By email, the attached picture also arrived huge (6.9c).
  - **The message**, before the link:
    - When the sunset has a story: **"I wanted to share this with you. Tap to read the story and respond:"**
    - When it has no story: **"I wanted to share this with you. Tap to respond:"**
    - The same words for sunrises (neither says "sunset"). The sender's name isn't needed: it comes from their phone.
  - **No "Post to Stories" choice for now** (decided December 26, 2026). Posting the Stories picture comes with the phone app's share panel (below).
  - This covers Share on Entry Detail and Share again on From your friends. Sharing a set (6.10d) already sends only a link.
- **The Stories share card (for the phone app, later):** a full-photo card (vertical, sized for Stories) containing: the photo, title, and the story (if present). **No score**. Top-left, the Sunset Soul **logo with its name** (the logo mark and the "Sunset Soul" wordmark together) on a small translucent navy chip, so anyone who sees it knows where it came from (6.12c; changed November 29 from the logo mark alone).
- **When there is a native app** (later): tapping **Share** opens a share panel with large icons for **Instagram**, **Snapchat**, **TikTok**, and **Facebook**, plus **Messages** and a **More** button
  - Tapping an icon opens that app with the Stories share card ready to post
  - **Messages** and **More** send only the link and the message, as in the MVP
  - Icons appear only for apps installed on the phone
  - **More** opens the phone's built-in share menu (email, WhatsApp, and any other app)
- **Build note — don't reinvent sharing.** This panel works the way sharing works in most popular apps. Use each platform's own free sharing tools rather than building custom sharing:
  - Instagram and Facebook: Meta's "Sharing to Stories"
  - Snapchat: Snap's Creative Kit
  - TikTok: TikTok's Share Kit
  - Messages and More: the phone's built-in share menu (iOS and Android)
  - Our job is only to create the share card image and the Share Page link, then pass them to these tools.
- Share also includes a link to a simple web page for the entry (the Share Page), where friends can react (see 6.9)
- Share uses the device's native share sheet (text, iMessage, email, other installed apps) — **no in-app friend system or social graph in MVP**
- Recipients do not need the app to view a shared entry
- Shares sent by email follow the email rules in 6.9c (small preview photo plus a button to the Share Page)
- **Photo sizes for sharing.** Never share the original photo straight from the camera (often 4000+ pixels and several MB). The app makes a right-sized copy for each place the photo goes:

  | Where it's shared | Image size | Notes |
  |---|---|---|
  | Instagram, Snapchat, TikTok, Facebook Stories | 1080 × 1920 pixels (tall) | Standard Stories size; smaller looks blurry |
  | Text messages (link preview) | About 1200 × 630 pixels | The phone shows it as a preview bubble for the Share Page link |
  | Email | File 1200 pixels wide, displayed at 600 pixels wide | Fits the standard email width and stays sharp on modern phone screens (see 6.9c) |
  | Share Page (web) | About 1600–2000 pixels on the long side | Sharp, but compressed so it loads quickly |

  - All copies are compressed (JPEG or similar) to keep file sizes small.

### 6.7 Live Global Map
- **Later, after Explore (decided December 26, 2026):** public sunsets start as a simple page, **Explore** (6.14), so it never looks empty. The globe comes once there are photos from many places, and the time limit below only once there are enough photos to need one.
- Separate map view showing sunsets that users have explicitly chosen to post publicly (distinct action from friend share-out)
- Posted entries appear as pins/markers at a general (non-precise) location
- **Retention logic:**
  - Default visibility window: placeholder **72 hours** from post time (exact duration TBD, tunable post-launch)
  - Entries at the **Extraordinary** or **Once in a Lifetime** level may remain visible longer than the default window (exact logic TBD; see 6.4)
  - Community-vote-based retention is **out of scope for MVP** (Phase 2)
- Map is not real-time-as-captured; it reflects a rolling window of recent public posts, not live in-progress sunsets
- Photos with people are not posted publicly by default, and **photos of children are never allowed on the public map** (see 6.10)

### 6.8 Notifications (Nice to Have — include if feasible)
- Local notification reminding user of approximate sunset time based on device location
- User can enable/disable in settings

### 6.9 Friend Reactions

**Purpose:** Let friends respond to a shared sunset with a simple tap — no app download and no account needed. This stays within the MVP's "no friend list" rule: reactions are tied to a shared link, not to a friend connection.

#### 6.9a What friends see (Share Page)
The web page that opens when a friend taps a shared link. Its look matches the full-photo Stories share card.

- A small label at the top: *"[Name] shared a sunset with you"* (*"a sunrise"* when the entry is a sunrise, 6.11c; or *"[Friend], you're in [Name]'s sunset"* on a personal link, see 6.10g)
- The photo at the top of the page, with nothing on it
- Below it: the entry's title, date and place, and story (if present). **No score.** Long stories show the first four lines with **Read more** (decided November 28, 2026, to shorten the page).
- If the user chose to include their voice: a play button, *"Hear [Name] tell it"*, above the story (see 6.10f)
- **An invitation above the reactions,** asking the friend to reply to the sender:
  - Heading: **"Tap to let [Name] know you saw it"** (changed December 26, 2026, so it's clear the reactions are for tapping)
  - Smaller line underneath: **"Choose one or more."**
  - After the first tap: **"Got it. Now tap Send below."**
- Four reaction buttons in **one row** (emoji on top, label and count underneath; decided November 28, 2026): **Wow**, **Wish I was there**, **Love this!**, **Sending hugs**
  - Outlined buttons with a familiar **emoji above the words** (decided December 26, 2026, replacing the brand line icons and the "no emoji" rule for reactions): 😮 Wow, 🌅 Wish I was there (and "I was there!"), ❤️ Love this!, 🤗 Sending hugs. The words always show, because they carry the meaning. The emoji are the phone's own, so they look a little different on iPhone and Android. The same four are used on Explore (6.14).
  - Sending hugs responds to the person, so it fits happy and bittersweet stories alike.
- **Friends react first and give their name at Send** (decided December 5, 2026, after the live page was found locking the reactions, the reply box and the mic behind a name box with a Continue button):
  - The reactions, the reply box and the mic all work as soon as the page opens. Nothing is faded or locked.
  - A first-name box sits **just above Send**: label **"Your first name"**, with the line **"So [Name] knows who it's from."** under it. There is no Continue button, so Send stays the one main button on the page.
  - If the friend taps Send with no name, a gentle note appears under the box: **"Add your first name so [Name] knows it's from you."** (an outline and an icon, never red). Nothing they chose or wrote is lost.
  - Once given, the name is remembered on that device. Next time the box is replaced by one line under Send: **"Sending as Maria · Not you?"**. Tapping **Not you?** brings the box back.
  - Personal links (6.10g) already know the name, so they never show the box.
- When a friend taps a reaction:
  - The button fills with the `reaction-selected` color (peach blush), a small checkmark appears beside the count (never color alone), the icon gives one short animation (skipped under reduced motion), and the count goes up by one
  - (The separate note box is replaced by the one reply box below.)
  - Tapping the reaction again undoes it
- **After sending,** a short thank-you replaces the note box: **"Sent! [Name] will see your reaction."** (or, if the friend added to the story, **"Sent! [Name] will see your reaction and what you added to the story."**). Friends can still change their reactions afterward.
- **One reply box** under the reactions (decided November 28, 2026, replacing the separate note box and the Type it · Say it card): a card headed **"Add to the story"** holding one box with the placeholder **"Write back to [Name] (optional)"** and a **microphone button inside the box** to say it instead (see 6.10e), and the line "Only [Name] will read or hear it." One **Send** button sends the reactions and what they wrote or said together, with the first-name box just above it (see above).
- At the bottom (6.12a): "Shared from" with the Sunset Soul logo, the line **"Keep your sunsets and the stories behind them."** and a **Start your own sunset Journal** link that invites friends to join the app (the built-in growth path). It's styled as a text link, not a button, so Send stays the one main button on the page (design system rule).
- No app download or account is needed to react

#### 6.9b What the user sees (From your friends)
A screen opened from Entry Detail. The title is **"From your friends"**. The row that opens it on Entry Detail reads **"See what friends sent"**, with the status on a second line underneath ("Shared · 4 reactions · 2 added to the story"; "Not shared yet" before sharing), so it never wraps, even with large text.

**Naming (decided November 22, 2026):** "Afterglow" is the team's working internal name for this screen and feature. It is never shown in the app, because "From your friends" is clearer.

- A small photo and the entry title
- Reaction totals (how many of each of the four reactions)
- **Added to the story:** what friends added, typed or spoken, each marked "Private to you" (see 6.10e)
- A list of who reacted and any notes they left (e.g., *Steve: "Best night of the whole trip"*)
- A **Share again** button (same as 6.6)
- **Link settings:** Copy link, the place name friends see, and Stop sharing (moved here from Entry Detail)

**Knowing when someone responds (decided December 26, 2026)**
- **In the app:** a dot on the Journal tab, a card at the top of the Journal ("Steve loved your sunset"), and a "New reaction" tag on that sunset until it's opened. Covers reactions and replies from friends, and reactions from Explore.
- **By email, only for people who say yes:** the first time someone shares a sunset, the app asks **"Want an email when someone responds?"** (**Yes, please** · **No, thanks**). One email a day at most, family and friends only (never Explore), with a link to turn it off and the choice on the You screen.
- No reminder emails in the beta.

**Rules**
- Reactions are positive only. No negative reactions and no reactions about the score. **Reactions never change a sunset's level** (6.4).
- A friend can choose more than one reaction.
- Notes are optional and limited to one short line (about 100 characters).
- Friends give their first name in the box above Send (once per device), so the user knows who reacted. They can react and write first.
- Friends on the Share Page see only the reaction counts. Names and notes are seen only by the user who shared.
- The user can delete any reaction or note; the counts update.
- Colors follow the design system: `reaction-selected` (peach blush) for tapped reactions, `action` for the Send button. No red.
- Basic spam protection: limit how many reactions one visitor can send on one entry.

#### 6.9c Shared by email
When a sunset is shared by email, the email works like a postcard that invites the friend to the Share Page. It doesn't try to be the whole experience.

- **Small preview photo.** The photo is **displayed at 600 pixels wide** (the standard email width). The image file itself is 1200 pixels wide so it looks sharp on modern phone screens, and it's compressed to a small file size (under about 300 KB). Never send the full-size original photo in the email. (See the photo size table in 6.6.)
- Under the photo: **"[Name] shared a sunset with you"** and the entry title
- A clear button: **"See [Name]'s sunset and react"**, which opens the Share Page (6.9a), where the full-size photo and the reactions are
- For a sunrise, both lines say **"sunrise"** (6.11c).
- **Build note:** the full-size photo that showed up enormous in emails was the Stories picture attached by Share. Since December 26, 2026, Share sends only the link and the message (6.6), so a shared-by-email sunset arrives as the message with the link and its preview. If the app ever writes the email itself, use the 600-pixel-wide preview above.

**Not in MVP (later ideas)**
- More reactions beyond the four ("Sending love" is covered by Sending hugs)
- (Voice from friends is now in the MVP as part of Add to the story, 6.10e.)
- "Send one back" — friend replies with their own sunset (now planned: see the Friends Become Users PRD)
- Replying to a friend's reaction
- Push notification when a friend reacts (the in-app notices and the optional email in 6.9b come first)

### 6.10 Sunsets Together (people in your sunsets)

**Purpose:** People like to be in their sunset photos, and photos with people are likely to be shared more. Sunsets Together helps users remember who they were with, share sunsets with the people in them, and let those people add to the story. It stays within the MVP's "no friend list" rule: everything works through names the user types and links they send.

**Main principle: the AI notices people; the user names them.** No face recognition at any stage.

#### 6.10a People check at save (hidden)
- When an entry is saved, the same AI request that writes the Wow line also answers: are there people in this photo (yes/no, and roughly how many)?
- It never identifies anyone.
- The answer is not shown to the user. It is used to compare share and reaction rates for photos with and without people (section 3), and to decide when to offer "Who's in this one?" (6.10b).
- **Optional build note:** if it's easy, also save each photo's "fingerprint" (a numeric description of what the photo looks like) and the story's fingerprint at save. Nobody sees this in the MVP, but it prepares for Finding Your Sunsets in Phase 2. If it adds real work, skip it; old photos can be processed later.

#### 6.10b "Who's in this one?"
- Shown on the story screen only when the AI sees people. Optional; never blocks saving.
- The user types first names or nicknames (e.g., "Steve", "the grandkids").
- Names the user has used before appear as tappable chips, so the same person is always spelled the same way.
- Names can be added, changed or removed later in Edit.
- Names are seen only by the user (and used to personalize links in 6.10g). They never appear on the public map.

#### 6.10c Journal filter
- At the top of the Journal: **All · With people · Pure sky** (renamed from "Pure sunset" on November 29, 2026, so it fits sunrises too). The Journal opens on **Stories** with **All** selected; the filter works in both the Stories and Photos views.
- "With people" uses the people check (6.10a) or any entry with names. "Pure sky" is every entry with neither, sunrises and sunsets alike.
- Under the filter, when With people is chosen: a row of name chips ("Steve 12", "The grandkids 5"). Tapping one opens Sunsets with [Name].

#### 6.10d Sunsets with [Name]
- Tapping a name (on an entry, or from the name chips in the Journal) shows every sunset with that person, newest first: "Sunsets with Steve · 12".
- **Sharing one sunset stays the default** (Share on Entry Detail). Sharing a set is a separate, deliberate choice from this screen.
- **Share the set as one link:** the button reads **"Send Steve all your sunsets together"**, with the line "To share just one sunset, open it and tap Share."
  - A review step lists the sunsets with checkmarks, so the user can uncheck any they'd rather not include.
  - The Share Page shows the set in a scrolling list: *"Louise shared 12 sunsets with Steve"*, each with photo, title and story.
  - **"Share my story"** on the review step, with the same two choices (**With my voice** chosen to start when any sunset in the set was told out loud; decided November 28, 2026). On the Share Page, each of those sunsets shows **"Hear Louise tell it"** under its title.
  - Friends react once to the whole set (one set of reactions, not one per photo), with the same one-row reactions and one **"Write back to Louise"** box with a microphone (typed or spoken).
  - **Stop sharing** works for the set as it does for single sunsets.

#### 6.10e Add to the story (type it or say it)
**Wording (decided November 24, 2026):** "Add to the story" replaces "Add your side of the story" and "memory" everywhere, because "side of the story" can sound like a disagreement. It also works for friends who weren't there.
- On the Share Page, under the reactions: **"Were you there? Add to the story."**
- **Every friend the user sends the sunset to can add to the story,** on the normal link and on personal links.
- The friend **types it** in the reply box, or **says it** with the microphone button inside the box (one box replaces the separate note box and Type it · Say it buttons, decided November 28, 2026):
  - **Type it:** what they want to add, from a short note to a longer memory (limit to be set, e.g. about 500 characters).
  - **Say it:** tapping the mic records in the web page. The browser asks once for microphone permission. **Up to 1 minute.** The AI turns it into text as well, so the user can read or listen.
  - If recording isn't available (some in-app browsers inside Facebook, Instagram or messaging apps block the microphone, as do some older phones), the page quietly offers typing only.
- No app or account needed. The friend gives their first name in the same box above Send as for reactions (6.9a), or it's already known from a personal link (6.10g).
- The user sees each one on Entry Detail and on the From your friends screen as **"Steve added to the story"**, with a play button if it was spoken.
- Only the user sees or hears what friends add. The user can delete anything a friend added.
- **What friends add never changes the sunset's level:** it doesn't trigger or feed the moment check (6.4).
- **Build note:** reuse the pieces from the user's own voice story (recording, time limit, saving, playback, speech to text). The new part is recording inside a web page.

#### 6.10f Share it in your own voice
- If the user's story was spoken, the Before you share step asks **"Share my story"** with two big choice cards (the same style as "Who are you sending this to?"): **With my voice** ("Your voice (0:48) and the written story") and **Just the written story** ("No voice"). **With my voice is chosen to start** (decided November 28, 2026). It was a switch, off by default, at the far right of the screen: people didn't see it, so friends got no way to listen.
- When on, the Share Page shows a play button, *"Hear Louise tell it"*, above the written story.
- The voice is never on share images or the public map, only on the Share Page link.
- If the user turns it off later, or deletes the recording, the voice disappears from the Share Page.
- **Change to the November 8 voice decisions (decided November 22):** "Only you can hear it" and "Friends never hear it" are replaced everywhere. New wording: **"Private until you share it"** on recording rows (story screen, Entry Detail); **"Your recording is private. You decide if friends hear it."** on the first-time microphone sheet; **"Your recording and story stay private until you share them."** as the note on the story screen. What friends add to the story (6.10e) is marked **"Private to you"**. Updated in the screen designs and the flow fixes doc.

#### 6.10g "You're in Louise's sunset" and "I was there!"
- When the user shares a photo that has names, the Before you share step asks **"Who are you sending this to?"**, with the name chips plus **Someone else**.
- Choosing a name creates a personal link for that person:
  - The Share Page reads **"Steve, you're in Louise's sunset"**.
  - Steve isn't asked for his first name.
  - Steve sees **"I was there!"** in place of "Wish I was there" (four reactions stay the limit).
- **Someone else** creates the normal link (6.9a).
- Photos without names skip this step, so sharing stays one tap.
- Known limitation: if Steve forwards his personal link, others will see "Steve, you're in…". Acceptable for the MVP.

#### Privacy and safety rules (6.10)
- No face recognition and no face fingerprints, at any stage.
- The Wow line never identifies people (6.4a).
- People in a photo never raise its score or its level by themselves, and appearance is never judged.
- Names, what friends add to the story, and the user's voice are private to the user unless the user shares them as described above.
- Explore (6.14) and the later globe: before a photo with people is posted, the app says so and the person confirms they're okay with it and that there are no children in it. **Photos of children are never allowed;** AI also checks every photo.

#### Sunsets Together — Phase 2 (not in MVP)
- Gift a sunset: send a sunset as a card on a chosen date (anniversary, birthday), with a personal message
- Afterglow keepsake (Afterglow is the internal name for From your friends): save the photo, story, reactions and what friends added as one keepsake page
- A Share Page that opens like a sunset (the photo warms from dusk to full color)
- We found your sunsets: simple version first (pick many sunset photos at once on day one, landing with their real dates and places), then a full version where the app finds the sunsets in the camera roll

#### Finding Your Sunsets — Phase 2 (separate feature)
Uses the photo and story fingerprints (6.10a) together with dates, places and names:
- **Ask your Journal:** search in everyday words ("the beach with the grandkids")
- **More like this:** similar sunsets on Entry Detail
- **Pick the best one:** suggest the best of several nearly identical shots
- **Automatic collections:** by sky (On fire, Pastels, Stormy), by place (Ocean, Mountains), by people moment (Silhouettes, Family, Just the two of us, Pets) and by trip

#### Later
- Sunset books (printed, with stories and what friends added)
- Season recaps ("Your sunset people this summer")
- Same spot over the years
- Look-alike sunsets on the Live Map

### 6.11 Sunrises (decided November 29, 2026)

**Purpose:** A beta user asked whether they could keep sunrises too. Sunrises go in the same Journal as sunsets, with a label. Many people never get up for a sunrise, so **people who haven't saved a sunrise see nothing about sunrises**; nobody should feel they're missing out.

**Main principle: one Journal, one label.** Sunrises are not stored or shown separately. Everything that works for a sunset (stories, scoring, names, sharing, From your friends, sets, copies for friends) works for a sunrise with no extra building.

#### 6.11a The Sunrise or Sunset label
- Every entry is labeled **Sunset** or **Sunrise**.
- **The app works it out from the photo's time and place, not from the picture.** AI can't reliably tell a sunrise from a sunset by looking; even people get it right only about half the time. A photo taken before the middle of the day where it was taken (solar noon) is a **Sunrise**; after, a **Sunset**.
- No place on the photo: use the photo's time zone and the clock (before 12 noon = Sunrise).
- No time on the photo (screenshots, photos sent by a friend): **Sunset**.
- **The person can always change it**, on the New sunset screen and later in Edit. Their choice wins and the app never changes it back.
- If the person changes the date taken (**Change**), the label is worked out again, unless they've already chosen it themselves.
- Entries saved before this is built are labeled once, the same way.
- Copies in a friend's Journal (Friends Become Users) keep the owner's label.

#### 6.11b New sunset screen: the Sunset | Sunrise switch
- A two-part switch under the date and place rows: **Sunset | Sunrise**. **Sunset is on the left and is chosen whenever the app can't tell**; for photos taken in the morning, the app chooses Sunrise. One tap changes it.
- Same look as the Stories · Photos switch; at least 48pt tall; the chosen side is shown with more than color (the design system's selected style).
- When Sunrise is chosen, the screen title reads **New sunrise**. The header's **New sunset** button and the app name stay as they are.
- The same switch appears in **Edit**.

#### 6.11c Where the label shows
- **Entry Detail:** the date line reads "November 29 · Sunrise · Carlsbad, CA", with a small sunrise line icon (sun on the horizon with an up arrow) in the quiet text color. **Sunsets show nothing extra**, since sunset is the usual case.
- **Journal, Stories cards:** the same word and icon on the date line, for sunrises only.
- **Photos view:** nothing on the photos (design rule). The count reads **"15 sunsets · 2 sunrises"** for people who have saved any sunrises; everyone else sees "15 sunsets".
- **Share Page and email:** "Louise shared a **sunrise** with you" and "See Louise's **sunrise** and react". The share card is unchanged (only the logo mark).
- **Everywhere else the word stays "sunset"**: the New sunset button, "Sunsets with Steve", "Send Steve all your sunsets together", "Send Louise a sunset", the app name.

#### 6.11d No sunrise filter for now
- **"Pure sunset" is renamed "Pure sky"**, since it covers sunrises and sunsets with no people.
- The Journal filter stays **All · With people · Pure sky**. Sunrises and sunsets appear together in every choice, newest first.
- **There is no way to show only sunrises in the MVP** (decided November 29, 2026). A **Sunrises** chip in the filter row was drawn and rejected the same day: the row answers who is in the photo, and a Sunrises chip there would put sunrises on the same level as With people, and couldn't be combined with it.
- Because every entry is labeled from day one (6.11a), a sunrise filter can be added later with no reprocessing. It's on the Later List; when it comes back, it should be a quiet **"Show only sunrises"** link under the filter, shown only to people who have saved sunrises, never a chip beside With people.

#### 6.11e AI and safety follow the label
- The label is sent with the photo in the same AI request that writes the title, the Wow score and reason (6.4a) and the people check (6.10a). Titles, reason lines and **Need ideas?** story ideas fit a sunrise (for example "first light", never "last light"). No extra AI cost.
- **Safety check:** the existing "is this a sunset / is it safe" check (used when friends send a sunset back in Friends Become Users, and wherever else the scorer uses it) **accepts sunrises**. If it fails, the message is **"This one couldn't be sent. Try a sunrise or sunset photo."**

#### 6.11f Build notes (for Steve)
- On each entry, store the label (`sky_moment`: `sunset` or `sunrise`) and where it came from (`time`, `person`, `default`). The source shows how often the automatic rule is right.
- Sunrise and sunset times can be worked out from the photo's time and location with a free, standard library (for example SunCalc). No outside service, and no location leaves the app.
- Rename "Pure sunset" to "Pure sky" in the Journal filter (from Phase 4f, `sunset-soul-build-spec-sunsets-together.md` 1.3) and in the Later List.
- Add sunrises to the calibration set (6.4b) and re-run the reference test after the AI instructions change.
- Analytics (PostHog): `sky_moment_set` (with source), `sky_moment_changed`.

#### Later (see the Later List)
- A **sunrise filter** (a quiet "Show only sunrises" link under the Journal filter), sunrise counts on Your Sunset Map, sunrise map pins, sunrise story prompts ("What got you up this early?"), sunrise reminders, and **Bookends** (a sunrise and a sunset from the same day or trip, shown as a pair).

### 6.12 Inviting friends to start their own sunset Journal (added November 29, 2026)

**Purpose:** Sharing is how Sunset Soul grows. Every place a friend meets a sunset should gently tell them what Sunset Soul is and how to start their own Journal, without pop-ups or "download our app" banners (invite at emotional moments).

**What already does this:** the Share Page link (6.9a), personal links with "I was there!" (6.10g), shared sets (6.10d), Add to the story (6.10e) and the email postcard (6.9c). Next comes Release A (Friends Become Users): "Claim your sunsets" and "Send Louise a sunset". This section fills four gaps.

#### 6.12a The Share Page footer
- The link reads **"Start your own sunset Journal"** (was "Start your own Journal"), here and everywhere it appears.
- Above it, one line in the story font: **"Keep your sunsets and the stories behind them."** It tells a friend what Sunset Soul is in one sentence. (No "free"; decided November 29.)
- Order, at the bottom of the page: "Shared from" with the logo, the line, the link. Still a text link, so Send stays the one main button.
- Personal links, once Release A is built, use the claim wording instead ("Steve, you're in 8 of Louise's sunsets. Start your own sunset Journal and they'll be waiting for you.").

#### 6.12b Friends who aren't in the photo
- Before Release A, the footer line (6.12a) is what helps them most: it explains the app in one sentence instead of a bare link.
- After Release A, every friend also gets "Send Louise a sunset" and "Want to keep this one? Save it to your own Journal."

#### 6.12c Share images carry the Sunset Soul name
- Share cards (6.6) show the **logo mark with the "Sunset Soul" wordmark** together on the small translucent navy chip, top-left. Before, they showed the mark alone, so someone who saw a shared sunset on Instagram or Facebook had no way to find the app.
- Still nothing else on the photo: no score, no web address, no "download" text.
- This changes a design system rule (shared images); updated in `sunset-soul-design-system.md`.

#### 6.12d Invite a friend
- **You screen:** a small card, the same shape as the one-time card below: **"Know someone who'd love Sunset Soul?"** · "Invite them to keep their sunsets and the stories behind them." · **Invite a friend** (text link with a share icon). Always there; no Dismiss button. It matches the one-time card below, with "Sunset Soul" in place of "this", since no sunset is on screen.
- **One-time card on From your friends,** the first time a friend reacts to one of the user's sunsets (a happy moment): **"Know someone who'd love this?"** · "Invite them to keep their own sunsets and the stories behind them." · **Invite a friend** (text link) · a Dismiss (×) button. Shown once, never again after it's dismissed or used.
- Both open the phone's share menu with a ready message the user can edit: **"I keep my sunsets and the stories behind them in Sunset Soul. Start your own sunset Journal: [link]"**. The link opens the Sign in screen in sign-up mode.
- No contact lists, no reminders, no rewards. The user decides who to send it to.
- **Build note (for Steve):** reuse the referral cookie already set by `/s/[id]/join` (`REF_COOKIE`) so sign-ups from invites can be counted. Analytics: `invite_card_shown`, `invite_card_dismissed`, `invite_shared` (with where: `you_screen` or `card`), and sign-ups with the invite referral.

### 6.13 Public pages (added December 1, 2026)

**Purpose:** two web pages anyone can see without signing in: the **homepage** and the **FAQ page**. They tell people what Sunset Soul is, answer their questions before they sign up, and let search engines and AI answer tools (ChatGPT, Perplexity, Google's AI answers, Claude) find and describe Sunset Soul. Every other screen is private: the Journal and all signed-in screens need an account, and Share Pages open only for people with the link.

#### 6.13a Homepage (`sunsetsoulstories.com/`)
- The first page beta testers see. Its job is to turn visitors into users with **Start your own Journal**. Signed-in people who open sunsetsoulstories.com go straight to their Journal.
- **Signed-in people can open it from the app** (decided December 26, 2026; 6.13c). They see the same page, with **Your Journal** in place of Sign in, and **Go to your Journal** in place of Start your own Journal (without "Free during beta. Nothing to download.").
- Full detail (wording, layout, link preview, tracking): `sunset-soul-build-spec-homepage.md`.
- **Added December 1:** a quiet line under the closing **Start your own Journal** button, **"Have questions? Read the FAQ."** (6.13c), and **FAQ** and **About** links in the footer.

#### 6.13b FAQ page, with About Sunset Soul (`sunsetsoulstories.com/faq`)
- **Starts with About Sunset Soul,** Louise and Steve's story and photo (`sunsetsoulstories.com/faq#about`). Then **about 25 short questions** in five groups (`#questions`): **The basics**, **Getting started**, **Telling your story**, **Sharing with family and friends**, **Privacy and safety**, with a Jump to list. Then one **Start your own Journal** button.
- **One page, not three** (decided November 30 and December 1): there's no separate How it works page (the homepage's three steps and the FAQ already cover it) and no separate About page (the About section at the top of the FAQ does that job, so the story comes first without a second page).
- **Wording:** `sunset-soul-faq-page.md` (exact copy). **Build:** `sunset-soul-build-spec-seo-aeo.md`, Part 2. **Designs:** phone, desktop and the new FAQ links: https://claude.ai/artifact/C31m53SBzi3KuF7RWCQ9CW
- **Writing rules:** short answers; each answer's first sentence works on its own and names Sunset Soul (AI tools often quote just that sentence); no long dashes; questions phrased the way people ask them.
- **Keeping it accurate:** the FAQ describes how the app works, so **any change to a feature the FAQ mentions updates the FAQ answer in the same release.** Known updates coming: Delete my account (when Friends Become Users lets friends keep copies), the price once it's decided after beta, the AI answer if the AI services change, and a rarity levels question once levels are talked about publicly.

#### 6.13c Getting to the FAQ
People in our 50 to 65 audience often look for answers before they commit, and footers are easy to miss, so the FAQ is linked where questions come up:
- **Homepage:** "Have questions? Read the FAQ." under the closing button, and **FAQ** and **About** in the footer.
- **Sign in screen:** a small text link under the form, **"Questions? Read the FAQ"**. This is when people most often wonder whether it's safe or whether they need to download something.
- **You screen:** a **Questions and help** row, under the Invite a friend card and above Sign out, that opens the FAQ. Until now the app had no help link.
- **You screen, About Sunset Soul** (added December 26, 2026): a row just above Questions and help, in the same card, that opens the homepage. Until now signed-in people had no way to see it.
- **The small links at the bottom of the app's screens** (added December 26, 2026): **Home page · FAQ · Privacy · Terms**.
- **Not on the Share Page** (suggested): the Share Page stays focused on the sunset, the reactions and Send, and its footer already explains Sunset Soul in one line (6.12a).
- **Headers don't change,** except that signed-in people see **Your Journal** in place of Sign in on the homepage and the FAQ. No menu. The logo inside the app still opens the Journal. The logo on the FAQ page goes to the homepage.
- All of these are text links, not buttons, so each screen keeps its one main button (design system rule).

#### 6.13d Search and privacy
- **Only the homepage, the FAQ, Privacy and Terms are listed in search.** Share Pages, the Journal, sign-in and every signed-in screen are kept out, and AI crawlers are kept off Share Pages entirely (`sunset-soul-build-spec-private-pages-out-of-search.md`, merged December 1).
- **Analytics (PostHog):** `home_viewed` (homepage spec), `page_viewed` for `/faq` with where the visitor came from, so we can see visits from search engines and AI tools, and sign-ups from the FAQ through `/join?from=faq`. Also count taps on the new FAQ links: `faq_link_tapped` with where (`home_closing`, `sign_in`, `you_screen`).

### 6.14 Explore (added December 26, 2026)

**Purpose:** a page where people on Sunset Soul can see sunsets others chose to post, read the stories behind them, react, and add their own. It gives people something new to see each time they open the app, and a reason to post. Sharing with family and friends stays the heart of the app.

**Full detail:** `sunset-soul-plan-explore.md`. **Designs:** Journey K (K1 to K16), pictures k01 to k16 in `design/screens/`.

- **Who sees it:** only people signed in to Sunset Soul. A new tab: **Journal · Explore · You**. The app still opens on the Journal.
- **The page:** newest first, ten at a time with **Show more sunsets**, and an end ("You've seen them all"). No time limit for now. No level or score.
- **Posting is separate from Share:** **Post to Sunset Soul**, under Share on Entry Detail. The app asks every time whether to include the written story. **Remove from Explore** any time.
- **Private stays private:** first name and town only; never the exact location, names in the photo, or voice recordings.
- **Safety:** the sunset and safety check, the people and children checks, Report and Block. Louise and Steve check reports within a day. Sunsets a friend shared with you can't be posted.
- **Reactions show how many people reacted, never who,** to everyone, including the person who posted.
- No comments, no followers, no ranking.
- The privacy policy and terms change on the day Explore goes live (`sunset-soul-privacy-updates.md`).

## 7. Screens (MVP)

Designs for every MVP screen, in dark and light mode: https://claude.ai/artifact/XCsz8MDaV7vdQPb6UM5Wd2 (screen-by-screen detail in `sunset-soul-build-spec-flow-fixes.md`).

1. **Sign in** — email link or password, and a small "Questions? Read the FAQ" link (6.13c)
2. **Welcome** — "Welcome to Sunset Soul", first name (once)
3. **Journal** — Stories and Photos views, the All · With people · Pure sky filter (sunrises and sunsets together; opens on Stories and All), "Sunrise" on sunrise Stories cards, empty state; header with New sunset, bottom bar Journal · You
4. **New sunset** — choose from your photos (first) or take a photo, date and place, Sunset | Sunrise switch ("New sunrise" title when Sunrise is chosen), Add your story / Save for now
5. **The story behind this moment** — type first, "Who's in this one?" names (when the AI sees people), Need ideas?, Rather talk than type?; first-use microphone note; recording; review and edit (recording playback, Add more, Delete recording, Help me polish it, title, Save)
6. **Entry Detail** — full photo, title, date and place ("· Sunrise ·" for sunrises), names ("With Steve"), the level card (tappable badge, Sky and Moment lines, "Was this a special moment?"), story, recording, what friends added to the story, Edit (including the Sunset | Sunrise switch), Share (sends only the link and a short message, 6.6; what friends receive: Journey J), "See what friends sent" row, Score details (closed, with numbers and "How levels work"), Delete
7. **From your friends** (internal name: Afterglow) — the one-time "Know someone who'd love this?" invite card (6.12d), totals for four reactions, what friends added to the story, names, notes, Share again, link settings
8. **You** — first name, email, **Invite a friend** (6.12d), **About Sunset Soul** (opens the homepage) and **Questions and help** (opens the FAQ) (6.13c), Sign out; design: L1
9. **Share Page (web)** — "[Name] shared a sunset (or sunrise) with you", photo, title, optional "Hear [Name] tell it", story, "Let [Name] know you saw it", four reactions in one row, "Add to the story" with one reply box and a mic, a first-name box above Send (once per device, "Sending as Maria · Not you?" after that), one Send, thank-you, then "Shared from" Sunset Soul, "Keep your sunsets and the stories behind them." and "Start your own sunset Journal" (6.12a). Variants: personal link ("Steve, you're in Louise's sunset", with "I was there!") and a shared set ("Steve, Louise shared 11 sunsets with you"). Designs for the name box: Journey I (I1–I3)
10. **Sunsets with [Name]** — every sunset with one person, "Send Steve all your sunsets together", then a review step to leave any out
11. **Before you share** — "Who are you sending this to?" and "Share my story" (With my voice / Just the written story) (shown only when they apply)
12. **Rarity levels** (6.4) — the reveal, the level card, "What made it special?" (with "It was once in a lifetime"), Score details, Journal marks and "Show my best", "How levels work": Journey H (H1–H10, H6b, H6c, H9b), pictures in `design/screens/` (h01–h10)
13. **Live Map** and **Settings** — later; designed right before they're built (see the Later List)
    - **Explore** (6.14) and the new reactions: Journey K, pictures k01 to k16
14. **Homepage (web, public)** (6.13a): what Sunset Soul is, the three steps, Start your own Journal, "Have questions? Read the FAQ."; designs in `sunset-soul-build-spec-homepage.md`; when signed in: L2
15. **FAQ (web, public)** (6.13b): About Sunset Soul (Louise and Steve's story and photo), then about 25 questions in five groups, then Start your own Journal; designs: https://claude.ai/artifact/C31m53SBzi3KuF7RWCQ9CW

The separate Score Result screen is replaced by the level card and "Scoring…" on Entry Detail.

**Copyright footer (all screens):** Every screen above, including the Share Page, shows a small line at the bottom: **"© 2026 Sunset Soul. All rights reserved."** Use the smallest text size and a muted color from the design system so it doesn't compete with the content. The shared-by-email message (6.9c) ends with the same line.

## 8. Out of Scope for MVP

The full list of later features lives in `sunset-soul-later-list.md`.


- Public story feed
- In-app friend circle / social graph (sharing is share-out only; friend reactions are link-based, see 6.9)
- Community/audience voting on entries or on map retention
- Weighted or fully trained scoring algorithm
- Rare Sightings badges and collection (future feature; described in the Concept doc)
- Physical products, brand partnerships, or any monetization features
- Real-time "sunset happening now" map behavior
- Sunsets Together Phase 2 items and Finding Your Sunsets (see 6.10 and the Later List)
- Your Sunset Map and Sunset Bucket List (Later List). The MVP already saves the location and place name they need (6.3).
- A sunrise filter, sunrise counts, sunrise map pins, sunrise story prompts, sunrise reminders and Bookends (Later List; the MVP label in 6.11 is what they need)
- Later rarity items: the collection count, levels on the Share Page, map pins, rewards (Later List)
- Face recognition, at any stage

## 9. Open Questions / Dependencies

- [ ] Exact retention window and level logic for the Live Map (currently placeholder values)
- [ ] Login method (email vs. phone vs. social)
- [ ] AI vision provider and cost per photo for the Wow Factor
- [ ] Should Palette, Reach, and Setting also use the AI vision model (possibly simpler to build and more accurate) instead of pixel analysis?
- [x] Does the Wow reason line appear on the share card, Share Page, and Live Map? **Decided Nov 8, 2026:** no. It shows only on Entry Detail (owner).
- [ ] Location precision/privacy approach for map pins (general area vs. exact point)
- [ ] Platform priority — iOS first, Android first, or simultaneous
- [ ] Friend Reactions: does a share link stay open forever, or expire after a set time?
- [ ] Friend Reactions: can the user turn reactions off for a specific share?
- [ ] Sunsets Together: character limit for what friends type when they add to the story (about 500?)
- [ ] Sunsets Together: confirm the photo fingerprint can be saved cheaply in the MVP (optional)
- [x] Public photos: how to tell when a photo includes children. **Decided December 26, 2026:** an AI check on every photo, plus the person's confirmation when there are people in it (6.14)
- [ ] Place details (6.3, for Steve, later): how named spots like Torrey Pines get named, and whether state and country are stored on each entry or looked up from its location
- [ ] Sunrises (6.11, for Steve): when 6.11 is built, relative to Release A

**Decided November 22, 2026:** what friends add by speaking is up to 1 minute; every friend the sunset is sent to can add to the story; photos of children are never allowed on the public map; voice wording is "Private until you share it" (6.10f); the reactions screen is titled "From your friends" and its row says "See what friends sent" (Afterglow stays the internal name); the Journal switch is "Stories · Photos" with the filter "All · With people · Pure sunset" (renamed "Pure sky" on November 29); "Choose from your photos" comes before "Take a photo"; in the MVP (web app), photos taken in the app stay in the Journal with no extra save step.

**Decided November 28, 2026:** the Share Page is shorter: reactions in one row with counts, one "Add to the story" card with a single reply box and a mic button (replacing the note box and the Type it · Say it card), and long stories cut to four lines with Read more (6.9a, 6.10e, 6.10d). Also, the Include my voice switch becomes two choice cards under "Share my story" (With my voice / Just the written story), with With my voice chosen to start when the story was spoken (6.10f), and shared sets include the voice on each spoken sunset (6.10d).

**Decided November 28, 2026:** the Share Page is shorter: reactions in one row with counts, one "Add to the story" card with a single reply box and a mic button (replacing the note box and the Type it · Say it card), and long stories cut to four lines with Read more (6.9a, 6.10e, 6.10d). Also, the Include my voice switch becomes two choice cards under "Share my story" (With my voice / Just the written story), with With my voice chosen to start when the story was spoken (6.10f), and shared sets include the voice on each spoken sunset (6.10d).

**Noted November 24, 2026:** the app already saves each entry's location and place name, and the state and country can be looked up from the location, so the future Sunset Map needs no new building in the MVP (6.3). A place, for the Sunset Map, is a city or a named location such as a park or beach. **"Add to the story"** replaces "Add your side of the story" and "memory" for what friends add (6.10e).

**Decided November 29, 2026 (6.11 Sunrises):** sunrises live in the same Journal as sunsets, with a Sunrise or Sunset label worked out from the photo's time and place (not by AI looking at the photo), changeable with a **Sunset | Sunrise** switch (Sunset first and the default when the app can't tell); **no sunrise filter for now**: a Sunrises chip in the filter row was drawn and rejected the same day, because it would put sunrises on the same level as With people, so the filter moves to the Later List; **"Pure sunset" becomes "Pure sky"**; the Photos count reads "15 sunsets · 2 sunrises" for people with sunrises; the Share Page, the email and the New sunrise title say "sunrise" for sunrises, and the word stays "sunset" everywhere else; scoring, AI titles and the safety check accept sunrises. This replaces the November 24 Later List decision "Sunsets only". A sunrise filter, counts, map pins, story prompts, reminders and Bookends go on the Later List.

**Decided November 29, 2026 (6.12 Inviting friends):** the Share Page link reads **"Start your own sunset Journal"**, with the line **"Keep your sunsets and the stories behind them."** above it (no "free"); share images show the logo mark with the Sunset Soul name, so people who see a shared sunset can find the app; the You screen gets an **Invite a friend** row, and From your friends shows a one-time **"Know someone who'd love this?"** card the first time a friend reacts. Both invites open the phone's share menu with a ready message. Designs: Journey G on both pages of the screens canvas.

**Decided November 30, 2026 (rarity levels, agreed with Steve):** the score number is replaced by four rarity levels, **Everyday · Special · Extraordinary · Once in a Lifetime** (6.4). The scoring algorithm doesn't change: the four parts, Wow included, are scored at save and their average sets the starting level, which never changes. When the owner saves or changes the story or names, a small text check reads the story with photo clues saved at upload and can move the level up one for a meaningful moment; people alone don't count. Friends' reactions and additions never change the level, and copies in a friend's Journal carry only the sky level. Levels show from Special up on Entry Detail and in the Journal; Everyday has no mark; numbers stay in Score details. About a week of build. Full detail: `sunset-soul-prd-rarity-levels.md`; designs: Journey H.

**Decided December 1, 2026 (6.13 Public pages):** the homepage and a new FAQ page are the two pages anyone can see without signing in, and the only ones listed in search. The FAQ is one page: an **About Sunset Soul** section with Louise and Steve's story and photo first, then about 25 short questions in five groups (no separate How it works or About pages). It's linked from the homepage ("Have questions? Read the FAQ." and the footer), the Sign in screen ("Questions? Read the FAQ") and a new **Questions and help** row on the You screen, but not from the Share Page. Any change to a feature the FAQ mentions updates its answer in the same release.

**Decided December 2, 2026 (web address):** Sunset Soul moves from sunsetsoul.app to **sunsetsoulstories.com**. The main address is www.sunsetsoulstories.com; sunsetsoulstories.com and every old sunsetsoul.app address redirect to it, so links already sent keep working. In words people read, the address is written sunsetsoulstories.com. The contact email is **hello@sunsetsoulstories.com** (it forwards to a private inbox); hello@sunsetsoul.app keeps forwarding there too, and the sunsetsoul.app domain keeps being renewed so old links and emails still work. The app's name stays Sunset Soul.

**Decided December 5, 2026 (Share Page: react first, name at Send):** the live Share Page locked the reactions, the reply box and the mic until a friend typed a first name and tapped Continue. Now everything works as soon as the page opens, and the first-name box sits just above Send, with a gentle note if Send is tapped without a name and "Sending as [Name] · Not you?" once the name is remembered on that device. No Continue button, so Send stays the one main button. Personal links never show the box. Reported as a GitHub issue; designs: Journey I on both pages of the screens canvas (6.9a, 6.9b, 6.10e).

**Decided December 26, 2026 (sharing by text: one link):** a friend who got a sunset by text received two pictures, the tall Stories picture and the link preview, and only the link opened the Share Page. Share now sends only the link with a short message: "I wanted to share this with you. Tap to read the story and respond:" (or "I wanted to share this with you. Tap to respond:" when there's no story). No "Post to Stories" choice for now; the Stories picture waits for the phone app's share panel. This also stops the huge photo in shared-by-email sunsets (6.6, 6.9c). Designs: Journey J on both pages of the screens canvas.

**Decided December 26, 2026 (Explore, reactions and notices):** public sunsets start as **Explore**, a members-only page of sunsets people choose to post, before any globe or time limit (6.14). Reactions become emoji with words, with a heading that says to tap them (6.9a). People see new responses in the Journal, and can say yes to one email a day at most when family or friends respond (6.9b). No reminder emails in the beta. Designs: Journey K.

**Decided December 26, 2026 (homepage and FAQ from the app):** signed-in people were always sent to their Journal, so they could never see the homepage, and nothing in the app linked to the FAQ. The You screen gets **About Sunset Soul** (homepage) and **Questions and help** (FAQ), and the small links at the bottom of the screens become Home page · FAQ · Privacy · Terms. On the homepage, signed-in people see Your Journal in place of Sign in. The FAQ page needs building first (`sunset-soul-build-spec-seo-aeo.md`, Part 2). Designs: Journey L.
