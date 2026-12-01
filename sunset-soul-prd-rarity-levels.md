# Sunset Soul — Rarity Levels (feature PRD)
**Status:** **Agreed** (Steve, November 30, 2026; about a week of build). Written November 29, 2026 by Louise; updated November 30 with Steve's three refinements: the moment check runs when the story is saved and reads the story together with photo clues saved at upload; only the owner's own words trigger it; copies carry only the sky level. **Built December 1, 2026** (MVP section 4.1); Copies wait for Friends Become Users (4g step 2).
**What it changes:** replaces the score number in the main PRD (6.4 Where the score shows, 6.4a Output, and the Score details row) with four rarity levels. The four scoring parts (Palette, Reach, Setting, Wow) and the Wow anchor points stay exactly as they are; they now feed the level.
**Screens:** pictures in `design/screens/` (h01–h10, h06b, h06c, h09b); live designs in Journey H of the MVP screens canvas: https://claude.ai/artifact/XCsz8MDaV7vdQPb6UM5Wd2
**Related:** main PRD `sunset-soul-prd.md` (6.4, 6.4a, 6.4b, 6.5, 6.10) · Later List `claude/sunset-soul-later-list.md` · Design System `claude/sunset-soul-design-system.md`

---

## 1. Why

- Today every sunset gets a number (for example 78) hidden in Score details. It's arbitrary: people can't do anything with it, and a number feels like a grade.
- We want a score people look forward to, collect, and feel a little proud of, without making the app a contest.
- The app is about the photo **and the story**. A sunset with the grandkids on your anniversary matters more than the sky alone, and the score should be able to say so.
- A rarity level is easier to understand than a number. "I got an Extraordinary" is exciting; "I got a 78" isn't.

### How we got here (November 29, 2026)
For Steve, so the reasons travel with the design:
- **Started from:** the score feels arbitrary and nobody knows what it's for. We wanted it to be something people care about, with **a little friendly competition, but not too much** for an audience aged 50–65.
- **Ideas tried and dropped:**
  - **Guess the score** (guess before the AI shows it): too boring.
  - **A three-part score** (Camera + You + Your circle, with friends' reactions counted): dropped because a level that moves with friends' taps would feel unstable, and a 1–5 "how did it feel" rating asks people to grade their own memories.
  - **Leaderboards and public rankings:** too competitive, and the people near the ocean would always win.
  - **A "How special was this?" scale:** a moment only moves a sunset up one level, so the answer is really yes or no; and almost everyone would say yes. Replaced by "Was this a special moment?" → "What made it special?", which asks for a few words instead.
- **What won:** rarity, like trading cards. "I got an Extraordinary" is exciting, it's collectible, it's a little competitive without ranking anyone, and it lets the people and the story count, not just the sky.
- **Names:** "Glow" and "Keepsake" were considered and dropped (Glow didn't feel right; Keepsake is old-fashioned).
- **Related ideas parked for later:** Tonight's Sunsets (a BeReal-style daily gallery, your circle first; on the Later List), Pick your favorite (choose between two of your own sunsets), Sunset of the Day (a few featured, never ranked), a sunset forecast ("Tonight could be a good one"), and scoring places instead of photos.

## 2. The four levels

| Level | Mark | What it means | From the sky alone, roughly |
|---|---|---|---|
| **Everyday** | none | A lovely, ordinary sunset | 6 in 10 |
| **Special** | 2 rays | Worth a second look, or a moment that mattered | 3 in 10 |
| **Extraordinary** | 3 rays | Stands out from most sunsets | 1 in 10 |
| **Once in a Lifetime** | 4 rays | The kind you remember for years | about 1 in 100 |

- **Everyday shows nothing.** Most sunsets are Everyday, and a label saying "Everyday" on someone's photo would feel like a low grade. With no mark it just looks like a lovely photo, as it does today.
- The word is **Everyday** (one word) when it does appear, for example in Score details.
- Names chosen November 29, 2026: plain words everyone understands, in an obvious order, that describe a sky and a moment equally well.

## 3. How the level is worked out

### Step 1: The AI grades the sky (when the photo is saved)
**The rule people see: "Your photo sets the starting level. Your story can move it up one."**
- The four parts, **Palette, Reach, Setting and the Wow Factor**, are scored 1–10 exactly as today (6.4, 6.4a), as soon as the photo is saved, and averaged. The scoring algorithm doesn't change.
- **The sky level never changes after save** (Steve, November 30). Adding or changing a story never re-scores the four parts; it can only add the one step for a moment (step 2).
- In the same AI request, the AI also notes any **photo clues** of an occasion or special place (a wedding dress, birthday hats, a graduation gown, a summit view) and saves them with the entry. **They aren't used at save** and never change the four scores; they wait for the story (step 2).
- The average sets the **sky level**:

| Sky average | Sky level |
|---|---|
| below 6.0 | Everyday |
| 6.0 to 7.4 | Special |
| 7.5 to 8.9 | Extraordinary |
| 9.0 and up | Once in a Lifetime |

- **These cut-offs are starting guesses, and we'll use them for now** (decided November 29, 2026). They're settings, not code, so they can change without rebuilding. Later, Louise and Steve check them with the 30–50 reference photos (6.4b): sort each photo into the level it deserves, see whether the AI's averages put them in the same levels, and move the lines until they match, with roughly the shares in section 2.
- Unchanged from 6.4a: people in a photo never raise the **sky** score by themselves, appearance is never judged, and sunrises are scored exactly like sunsets.

### Step 2: The AI checks for a meaningful moment (when the story is saved)
When the owner saves or changes their story or names, the AI answers one yes-or-no question, **"Is this a meaningful moment?"**, and writes a short **moment reason** (about 15 words or fewer).

**What counts as a meaningful moment:** a sign that the sunset *mattered*, not just who was there.
- **A milestone or occasion:** an anniversary, birthday, wedding, graduation, retirement, or a first or a last ("our first sunset in the new house").
- **A reunion or rare time together:** "the first time the whole family's been together since Christmas."
- **A special place or effort:** the top of a mountain, a dream trip, the first sunset somewhere new.
- **Someone remembered:** "Mom's favorite beach," the first sunset after a loss.
- **The story says why it mattered,** in the person's own words.

**People are a clue, not the reason** (decided November 29, 2026). People in a photo never count as a moment on their own, even when they're named: lots of sunsets have people in them (a pickleball game with friends, a crowd on the pier), and if people alone counted, the levels would stop meaning anything. Names help the AI understand who's there and write a warmer reason, but the reason itself comes from the story or the occasion. If it mattered and the story doesn't say so yet, "Was this a special moment?" lets the person tell us (step 3).

**How it's gathered: from what the user already gives us, with no new questions.** The moment check reads, together:
- **The story**, typed or spoken (spoken stories already have text). This comes first: the person's own words.
- **The names** added on the story screen ("Who's in this one?", 6.10b), to understand who's there and word the reason, never as a reason by themselves
- **The photo clues** saved at upload (step 1), which can back up the story (a wedding dress with "our wedding day", a summit view with "we finally made it to the top")

**No story, no step up.** A sunset saved with "Save for now" shows its sky level until a story is added, even if its photo clues suggest an occasion. "Was this a special moment?" is always there (step 3). The story screen comes right after saving, so most people add one straight away.

**If yes, the sunset moves up one level.** Only one, however many signs there are. Examples:

| The sunset | Sky level | Moment? | Final level |
|---|---|---|---|
| Ordinary sunset from the backyard, nobody in it | Everyday | No | **Everyday** (no mark) |
| Pickleball with friends at sunset, no story | Everyday | No (people alone don't count) | **Everyday** |
| Grandkids silhouetted, no story | Everyday | Not yet ("Was this a special moment?" is there) | **Everyday** |
| Grandkids silhouetted, story: "their first visit since they moved away" | Everyday | Yes | **Special** |
| Brilliant pink sky over the ocean, nobody in it | Extraordinary | No | **Extraordinary** |
| That same sky, on your anniversary | Extraordinary | Yes | **Once in a Lifetime** |
| Soft sunset from a summit you finally climbed, story: "we finally made it to the top" | Special | Yes | **Extraordinary** (or the person calls it Once in a Lifetime, step 4) |
| A wedding photo saved with "Save for now", no story yet | Special | Not yet (no story) | **Special** until a story is added |
| The same photo, story: "our wedding day" | Special | Yes (story, backed up by the dress) | **Extraordinary** |

**Rules**
- **The moment check runs only when the owner saves or changes their own story or names** (Steve, November 30). It's a small text check using the story, the names and the saved photo clues; the photo isn't sent to the AI again, and the four sky scores aren't re-run.
- **Only the owner's own words trigger it.** Friends' "Add to the story" (typed or spoken, 6.10e) never triggers the moment check and is never read by it, the same rule as reactions: friends never change the level.
- **The level only goes up, never down,** when the moment check runs again. (The person can still undo their own choices, steps 3 and 4.)
- **The moment reason comes from the story or the occasion,** never just from who's there: "The Sequoia trek you and Steve talked about for twenty years," not "With Steve." It never identifies people from their faces and never comments on how anyone looks. It may use names the user typed and words from the user's story.
- **A hard story still counts.** A sunset saved the night after losing someone is meaningful; the reason should be gentle ("Remembering your mom at her favorite beach").
- If the AI is unavailable, the sunset is saved with no level yet and "Scoring…" shows, as today. Saving is never blocked.

### Step 3: The person can add a moment the AI missed
The AI can't see everything (a quiet sunset alone after a hard day, with no people and no story yet). So:
- When the AI finds **no** moment, Entry Detail shows a small text link under the level: **"Was this a special moment?"**
- Tapping it opens a short sheet: **"What made it special?"** with a typing box, the microphone ("Rather talk than type?", the same voice tools as the story screen) and the checkbox "It was once in a lifetime" (step 4).
- Saving it:
  - adds what they wrote or said **to the end of the story**, as a new paragraph they can see and edit (and to the recording list if spoken);
  - marks the moment as **yes**, with the source **person**;
  - moves the sunset up one level, with a short reveal (section 4.1);
  - writes the moment reason from their words.
- It isn't just a yes button, on purpose: asking "what made it special?" keeps people from lifting every sunset, and it brings in more stories (a main PRD success measure).
- The link disappears once a moment is found or added. Deleting the added paragraph from the story doesn't lower the level (levels only go up), but the person can remove the moment from Score details ("Remove this moment").
- No new question is ever asked while saving. The flow to save a sunset stays as it is.

### Step 4: The person can call it Once in a Lifetime
People know when something was once in a lifetime, even when the AI doesn't. But it shouldn't be offered on every sunset: a link on every Entry Detail would get tapped for sunsets that weren't (decided November 29, 2026).
- **It lives inside the "What made it special?" sheet** (step 3), under the typing box and the microphone: a checkbox, **"It was once in a lifetime"**, unchecked to start.
- When it's checked, a line appears under it: **"This will be your 2nd Once in a Lifetime this year."** (or "your first", "your 3rd"…). Counted by calendar year, from the sunset's date.
- **Add to my story** then adds the moment and makes the level Once in a Lifetime, with the line **"You called it"** under the mark, and the full reveal plays (section 4.1).
- **No hard limit.** The yearly count is a gentle reminder that keeps the level meaningful; if every sunset were once in a lifetime, none would be. Needing a few words about what made it special also keeps it from being a casual tap.
- **When the AI already found a moment** (so "Was this a special moment?" isn't shown), the same choice is in **Score details**, opened: a text link **"It was once in a lifetime"** that opens the same reminder as a short sheet (**Yes, it was** · **Not this one**). It's never on the main part of Entry Detail.
- **Undo:** in Score details, **"Undo, go back to [level]"** returns the sunset to the level the app worked out. No sheet, no warning.

### What doesn't count
- **Friends' reactions never change the level** (decided November 29, 2026). The level stays stable once set; a level that moved up and down with friends' taps would feel unreliable. Reactions keep their own place on From your friends.
- **What friends add to the story never changes the level either** (Steve, November 30): it doesn't trigger or feed the moment check.

### Copies in a friend's Journal (Friends Become Users)
- **A copy carries only the sky level** (Steve, November 30). The moment belongs to the person who saved the sunset: if Louise's anniversary moved a sunset up to Once in a Lifetime, Steve's copy shows its sky level (for example Extraordinary), with no moment reason and no "You called it".
- On his copy, Steve can add **his own** moment through his own story or "Was this a special moment?" (and call it once in a lifetime); that moves only his copy up. The moment check on a copy reads only what Steve writes there himself, never Louise's copied story or what he added as a friend.
- Louise's level and moment never change because of anything on Steve's copy, and the other way around.

## 4. Where levels show

### 4.1 MVP

**The reveal (Entry Detail, right after saving)**
- Today Entry Detail shows "Scoring…" and then the Wow line. Now the level arrives in that spot like a small surprise:
  - **Everyday:** no reveal. The Sky reason line simply fades in where "Scoring…" was, as the Wow line does today.
  - **Special:** the badge fades in.
  - **Extraordinary:** the badge fades in and its rays draw in one by one.
  - **Once in a Lifetime:** the rays draw in, a soft apricot glow passes once across the badge, and the line **"The kind of sunset you'll remember."** appears.
- **When the moment lifted the level,** the reveal says how: **"Extraordinary sky + a moment with the grandkids"** above the badge, for the first viewing only.
- The reveal plays **once per level change** (first save, a moment found when a story is saved, a moment added, called Once in a Lifetime). Usually the story is told before Entry Detail first opens, so the first reveal already includes the moment; if the story comes later, a small reveal plays when the level goes up. Opening the sunset later shows the level still, with no animation.
- **Reduced motion** (the phone's setting): no animation; the badge simply appears.

**Entry Detail**
- Under the title and date (where the Wow line is today), the **level card**:
  - the **level badge** (apricot pill: Sunrise rays mark + level word, navy text). **The badge is tappable** (with a small down arrow inside it): it scrolls down to Score details and opens it. Score details also stays reachable from its own row at the bottom.
  - **Sky:** the Wow reason line, as today
  - **Moment:** the moment reason (only when there is one)
  - the text link **"Was this a special moment?"** (only when there's no moment). This is the only link on the card; "It was once in a lifetime" is inside its sheet (step 4).
- **Everyday sunsets have no badge.** Their card shows only the Sky line and the one link, so the photo and story still lead.
- The **Score details** row stays at the bottom (closed). Its apricot badge shows the **Sunrise rays mark** instead of the number (nothing for Everyday). Opened, it shows the level, the four parts with their bars (numbers stay here, for the curious), the sky level and whether a moment moved it, **Remove this moment** or **Undo** when the person added a moment or called it, and **"It was once in a lifetime"** when the AI found the moment (step 4).

**Explaining the levels (added November 29, 2026)**
- **No intro card on the first sunset** (decided November 29, 2026): it would interrupt people right after telling their story. Instead, levels are explained when they start to matter:
  - **The first time a sunset reaches Special or higher,** the reveal adds one line under the badge, **"Your first Special sunset"** (or "Extraordinary", "Once in a Lifetime"), and a text link **"How levels work"** that opens the sheet below. Shown once, on that sunset's first viewing.
  - **Until then, a quiet link:** on a person's first 3 sunsets, if none has reached Special yet, a small text link **"How levels work"** (quiet text color, with a small info icon) sits under "Was this a special moment?". It disappears after the 3rd sunset, once it's been tapped, or once they've had a Special or higher sunset.
  - Existing users: the first Special or higher sunset saved after release gets the line. The quiet link isn't shown to people who already have 3 or more sunsets.
- **"How levels work"**, a text link in Score details (opened), always there. It opens a sheet with the same four levels, plus how a level is worked out in everyday words, opening with the rule **"Your photo sets the starting level. Your story can move it up one."** (the photo's four scores set the starting level; a story that says why it mattered moves it up one; people alone don't count; "Was this a special moment?" if the app missed one; you can say it was once in a lifetime when you tell what made it special; friends' reactions don't change it) and a **Done** button.
- **Everyday in Score details:** the level reads **"Everyday"** with the line **"Most sunsets are. Every one is worth keeping."** This is the only place the word Everyday appears for a sunset; it's never on photos, cards or the Journal.

**Journal**
- **Stories view:** on Special and higher cards, a small level pill (apricot, navy rays and level word) on its own line **under the date and place**, above the title. (It doesn't fit on the date line with a long place name.) Everyday cards show nothing extra.
- **Photos view:** a small round apricot mark with the navy Sunrise rays in the **bottom-left corner** of Special and higher photos (2, 3 or 4 rays). Everyday photos have nothing on them. **This is a change to the design rule "nothing goes on a person's photo inside the app"** (see section 7).
- **Show my best:** a quiet text link under the All · With people · Pure sky filter: **"Show my best (7)"** (Extraordinary and Once in a Lifetime). On, it reads **"Showing your best · Show all"**. It works with the people filter and in both views. Shown only once someone has at least one Extraordinary or Once in a Lifetime. **Not a chip in the filter row:** that row answers who's in the photo (the same reason a Sunrises chip was rejected on November 29). If it adds real work, it can move to Soon after launch.

### 4.2 Later (Later List)
- **Your collection:** "1 Once in a Lifetime · 4 Extraordinary · 18 Special" at the top of the Journal or on the You screen; tap a level to see those sunsets. Everyday isn't counted. Better once people have 20 or more sunsets.
- **Share Page and share images:** the mark only for Extraordinary and Once in a Lifetime, so it reads as "look at this one!", never as a grade. The owner can turn it off before sharing. Decide after seeing whether owners care about levels.
- **Sunsets with [Name]:** "You and Steve: 23 sunsets · 2 Once in a Lifetime."
- **Your Sunset Map:** Once in a Lifetime pins glow slightly brighter.
- **Tonight's Sunsets (circle):** a small spotlight on an Extraordinary sunset.
- **Live Map:** Extraordinary and Once in a Lifetime sunsets stay up longer (replaces the "high composite score" rule in 6.7).
- **Recaps and On this day:** "Your 3 Once in a Lifetime sunsets of 2026."
- **Rewards and keepsakes:** your first Once in a Lifetime earns a free print; the year's sunset book opens with them.
- **Rare Sightings badges** stay a separate, later idea and can sit beside the level.

## 5a. Screens (Journey H, dark and light pages)
| Frame | What it shows |
|---|---|
| **H1** | The reveal right after saving: Once in a Lifetime, lifted by a moment ("Extraordinary sky + your 40th anniversary"); badge tappable |
| **H2** | Entry Detail, Extraordinary with no moment: tappable badge, Sky line, "Was this a special moment?"; Score details row with the mark |
| **H3** | Entry Detail, Everyday: no badge, Sky line, "Was this a special moment?" |
| **H4** | "What made it special?" sheet: typing box, microphone, "It was once in a lifetime" checkbox (unchecked), Add to my story |
| **H5** | The same sheet with the checkbox checked: "This will be your 2nd Once in a Lifetime this year." |
| **H6** | Score details opened, called by the owner: "You called it", the app's own level, four parts, Undo, How levels work |
| **H6b** | Score details when the app found the moment: "It was once in a lifetime" link, How levels work |
| **H6c** | Score details for an Everyday sunset: "Everyday · Most sunsets are. Every one is worth keeping." |
| **H7** | Journal, Stories: level pill under the date (Special and up), "Show my best" link |
| **H8** | Journal, Photos: small round mark on Special and up; Everyday has nothing |
| **H9** | First Special sunset: "Your first Special sunset" and "How levels work" in the reveal (the moment comes from the story: a trek waited 20 years for) |
| **H9b** | First 3 sunsets, all Everyday: a quiet "How levels work" link |
| **H10** | "How levels work" sheet, opening with "Your photo sets the starting level. Your story can move it up one." |

Next to Journey H, two comparison boards show the level marks that were considered ("Level mark options" and "Beams, reworked"); A2 Sunrise rays was chosen.

## 5. Design (summary; full rules in the Design System)
- **The mark: "Sunrise rays"** (option A2, chosen November 29, 2026): a big half sun sitting on a straight horizon, with 2, 3 or 4 thick, rounded rays above it for Special, Extraordinary and Once in a Lifetime. A cousin of the "Last Light · Beams" logo, redrawn with thick shapes because the logo's thin tapered beams turned into faint scratches at badge size. Options considered (sparkles, suns, stars, dots, bars, one icon per level, word only, and six beam redraws) are on the screens canvas next to Journey H.
- **Color: apricot as a fill, navy rays and text,** in both dark and light mode (apricot is never a text or icon color). No new colors, no red, no gold, no drop shadows.
- **Once in a Lifetime** looks the same as the other levels at rest (4 rays). Its specialness is in the reveal: the glow passes once.
- **The tappable badge** has a small down arrow inside it and is at least 48pt tall. Badges that aren't tappable (Journal, Score details) have no arrow.
- **The quiet "How levels work" link** (H9b) uses the quiet text color, 15pt, with a small info icon, so it sits below "Was this a special moment?" in importance.
- Text sizes and tap targets follow the design system: nothing under 15pt, links at least 48pt tall.
- **Wording:** the level words are capitalized as names: Everyday, Special, Extraordinary, Once in a Lifetime. In sentences: "your 2nd Once in a Lifetime this year".

## 6. Success measures
- How often people open Score details, before and after (the main PRD's test of whether people care).
- % of saved sunsets at each level, and how often a moment lifts the level (by the AI vs. added by the person). Used to tune the cut-offs.
- % of sunsets where **"Was this a special moment?"** is tapped, and how many of those add words or a recording. Does it raise the share of sunsets with a story?
- How many people call a sunset Once in a Lifetime, how many per person per year, and how often they undo it.
- Use of **Show my best**.
- How often **"How levels work"** is opened, and from where (first Special line, quiet link, Score details).
- Share rate for Extraordinary and Once in a Lifetime sunsets vs. others (do people share their best more?).

## 7. Changes to earlier decisions
- **6.4 "Where the score shows"** changes from "only in Score details, never on a photo or in the Journal" to: **levels show from Special up on Entry Detail and in the Journal; Everyday shows nothing; numbers stay inside Score details only.** Still never on the Share Page, share images or From your friends in the MVP.
- **Design System, "the photo leads; nothing goes on a person's photo"** gets one exception: the small round level mark in the corner of Special and higher photos in the Journal's Photos view. Nothing else goes on photos.
- **6.4a Output:** the Wow reason line is now shown as the **Sky** line in the level card. Same rules. The same AI request also saves the photo clues (step 1).
- **Friends Become Users PRD:** copies carry only the sky level; the friend can add their own moment.
- **6.5 Journal:** "Nothing is drawn on the photos (no score)" becomes "only the level mark, Special and up".
- **5. User stories:** "I want to see a score for my sunset when I'm curious" becomes "I want to see how rare my sunset was, and have the moments that mattered to me count."
- **Concept doc, Composite Score:** the simple average now sets the sky level instead of being shown as a number.

## 8. Build notes (for Steve)
- **Store on each entry:** `sky_average` (as today's composite), `sky_level`, `photo_clues` (short text from the save-time AI request, may be empty), `moment` (true/false), `moment_reason`, `moment_source` (`ai` or `person`), `level` (final), `level_source` (`worked_out` or `person`), `once_called_at` (date, when the person called it).
- **Level rule:** `level = sky_level + 1 if moment, capped at Once in a Lifetime`; if `level_source = person`, `level = Once in a Lifetime`. The stored level only goes up when the moment check re-runs; the person's own Remove this moment and Undo are the only ways down.
- **Cut-offs** (6.0, 7.5, 9.0) as settings the team can change. If a change would lower existing sunsets, keep their current level (only new sunsets use the new cut-offs) unless Louise decides otherwise.
- **AI requests (agreed November 30):** (1) **At save**, the existing request (photo + Sunrise/Sunset label) also returns `photo_clues`; nothing else changes and the four scores are final. (2) **When the owner saves or changes the story or names**, a small text-only request reads the story, the names and `photo_clues`, and returns `moment` and `moment_reason`. It never runs on friends' additions to the story (6.10e) and never re-runs the four sky parts.
- **Copies (Friends Become Users):** copy `sky_average` and `sky_level` only; the copy starts with `moment = false`, no `moment_reason`, `level_source = worked_out`. The friend's own story or "What made it special?" can set a moment on their copy.
- **Existing sunsets:** work out their sky level from the stored scores, and run the moment check once on those with a story or names (without photo clues, since those weren't saved then). No reveal for these.
- **The yearly count** in step 4 counts sunsets with `level_source = person` and the final level Once in a Lifetime, by the sunset's date, in the current calendar year. (Sunsets that reach Once in a Lifetime on their own aren't counted; the reminder is about the person's own calls.)
- **Calibration (6.4b):** add 10–15 moment cases to the reference set: people with no story (a group activity like pickleball; should be No), named people with no story (No), named people with a story that says why it mattered (Yes), a milestone story with no people, a summit, a remembrance story, a selfie with an ordinary sky, and a sunset with no moment at all. When rating the photos, also sort each into a level, to check the cut-offs. Check the AI's yes/no and reason lines against Louise's answers.
- **Analytics (PostHog):** `level_revealed` (level, lifted_by_moment), `special_moment_link_tapped`, `special_moment_added` (typed or spoken), `special_moment_removed`, `once_checked` (where: `sheet` or `score_details`), `first_level_line_shown`, `how_levels_link_shown`, `how_levels_tapped` (where: `first_level`, `quiet_link`, `score_details`), `how_levels_opened`, `once_called`, `once_undone`, `show_best_toggled`, and the existing Score details open event.

## 9. Questions for Steve
- ~~Roughly how big is this?~~ **About a week of build** (Steve, November 30). The sky level is quick because the four scores are already stored; most of the work is the screens: the level card, the "What made it special?" sheet and the Journal marks.
- ~~Can the moment check go in the same AI request as the Wow score?~~ **No:** Wow runs on the photo at save, before there's a story or names. Agreed approach (November 30): the save-time request saves photo clues; a small text check runs when the owner saves or changes the story or names, and reads the story with those clues (step 2).
- Is the reveal animation easy in the web app, or should the MVP use a simple fade for every level?
- Is **Show my best** small enough for the MVP?

## 10. Open questions (Louise)
- ~~Should people in the photo count as a moment on their own?~~ **Decided November 29: no.** People are a clue, not the reason (step 2).
- Cut-offs: **use 6.0 / 7.5 / 9.0 for now**; review later by rating the 30–50 reference photos.
- The exact reveal wording for each level.
