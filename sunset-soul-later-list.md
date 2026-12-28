# Sunset Soul — Later List
**Started:** November 8, 2026, by Louise. **Updated:** November 30, 2026: **rarity levels** (agreed; MVP PRD 6.4 and `sunset-soul-prd-rarity-levels.md`); the later rarity items are under "Rarity levels, later" below. November 29, 2026: **Tonight's Sunsets** added (a daily gallery of everyone's sunset from that evening, BeReal-style): your circle first in Release D, then everyone with the Live Map in Phase 6. Also November 29: sunrises. The MVP now labels each entry Sunrise or Sunset (PRD 6.11), with no sunrise filter for now. The sunrise ideas below were added (a sunrise filter, counts and pins on Your Sunset Map, sunrise pins on the Live Map, sunrise story prompts, sunrise reminders, Bookends), the November 24 "Sunsets only" decision was replaced, and "Pure sunset" is renamed "Pure sky". Before that, November 28, 2026: Continue with Google added to Soon after launch, Continue with Apple to the native app section. Before that, November 24, 2026: reorganized by *when* each feature should be built (Release A Friends become users, then Release B Your Sunset Map, then Release C Bucket List and trips; the story travels with every share; Phase 6 Live Map; proposed Release D Family Circle and Release E finding and looking back). Keepsakes and business are no longer tied to the holidays. Earlier updates: November 22 (Sunsets Together, Finding Your Sunsets, native app section).
**Updated December 26, 2026: Explore comes next.** Public sunsets start as a simple members-only page (`sunset-soul-plan-explore.md`, MVP PRD 6.14), built before the rest of Friends Become Users. The globe under "Phase 6: Live Map" and Tonight's Sunsets for everyone build on it later, and photos have no time limit until there are enough to need one. Also for later: a Stories | Photos switch on Explore (at around 50 sunsets), saving a place from Explore to the Bucket List, and sending someone's sunset to a friend.
**Updated December 27, 2026: "Where are you at sunset?"** added under "When it's a native app": a reminder and a live photo of wherever you are at sunset, shared with family and friends and kept apart from sunset posts.
**What this is:** features we've decided are *not* in the MVP, kept in one place so good ideas aren't lost, and arranged in the order we expect to build them. Each one is designed right before it's built, using the design system and the flow map. When a group is chosen for building, it gets its own build spec (like Phase 4e flow fixes and Phase 4f Sunsets Together).
**Related:** MVP requirements in `sunset-soul-prd.md` · MVP decisions in `sunset-soul-flow-fixes.md` · Concept doc "Later (v2+)".

---

## The order at a glance

| When | What | Why then |
|---|---|---|
| **Now** | MVP (PRD), Phases 4e and 4f | Test the core habit and whether photos with people are shared more |
| **Soon after launch** | Small fixes and basics | Things real users will need in the first weeks |
| **Release A** | Friends become users: "Claim your sunsets" and "Send one back" | Turns people who receive sunsets into people who keep their own |
| **Release B** | Your Sunset Map | Something new and different; a reason to come back that grows over time, and works for one person alone |
| **Release C** | Bucket List and trips | More reasons to open the app between sunsets |
| **Phase 6** | Live Map (and Tonight's Sunsets for everyone) | Needs enough users posting to feel alive |
| **Release D** *(proposed)* | Family Circle (and Tonight's Sunsets for your circle) | Connects people who are both users |
| **When it's a native app** | Phone-only features | Timing depends on the move to the App Store and Google Play |
| **Release E** *(proposed)* | Finding your sunsets and looking back | Valuable once Journals are large |
| **Not yet scheduled** | Good ideas waiting for a home, including keepsakes and business | Revisit after the MVP results |

**Release letters are working names.** Steve's build plan (`app-strategy-phases.md`) already uses Phase 5 to 10 (5 AI Story Capture, 5b user admin, 5c CI, 6 Live Global Map, 7 Hardening and beta, 8 Daily Ritual, 9 and 10 native apps). Steve gives each release a phase number when it's planned.

**Louise's decisions (November 24):** the personal map comes before the Live Map; the work is split into three smaller releases (together it was about three times the size of Phase 4f); **Friends become users (Release A) comes first**, before the Sunset Map (Release B), since it needs no friend list, builds on the personal links Steve just finished, and helps the app grow as the beta starts. Releases D and E are proposed and can move.

**To agree with Steve:** his plan (updated November 20) has the Live Global Map (Phase 6) next. Louise's decision puts Friends become users (Release A) next, then Your Sunset Map (Release B), both before the Live Map. The two share a lot (the map, clustering, the Map tab), so building the personal map first may also make the Live Map quicker. **Agreed November 25 (Steve):** Release A starts right away, before Phase 6, in `app-strategy-phases.md`.

**The story travels with every share (decided November 24).** Anywhere a sunset is shared in these phases (from a map pin, a map link, a trip, a set, or a friend's "Send one back"), the story goes with it, along with the voice if the user chose to include it. A sunset is never shared as a bare photo.

**Sunrises only show up for people who save them (decided November 29).** Every sunrise idea below follows the MVP rule in PRD 6.11: people who have never saved a sunrise see no sunrise counts, pins, prompts or reminders, so nobody feels they're missing out.

---

## Soon after launch
*Several of these are already in Steve's Phase 7 (Hardening and beta): account deletion, data export, and installing to the home screen.*
Small, low-risk additions that real users will need quickly. Could be one small build spec.
- **Dead-link page:** a kind message when a share link was stopped or the sunset deleted.
- **Account deletion and data export.** App stores require account deletion, and privacy laws expect people to be able to delete and download their data, so do this early.
- **Settings:** AI story help on/off, delete all recordings, notification choices.
- **"Add to Home Screen" guidance** (helps the web app feel like an app, and is needed for reminders on iPhone) and a short **first-time welcome tour.**
- **Favorites:** mark a sunset as a favorite and see only favorites in the Journal. Use a **star**, not a heart (the heart already means "Love this!").
- **"Be in it" capture tip:** a gentle suggestion to turn around and take a silhouette photo against the light. Supports the people test.
- **Safety: a gentle check on saved stories** (before a wider public launch): if a story suggests someone is in crisis, show a kind message with a crisis line for their country. The old interview had this, triggered by its follow-up questions; the Phase 4e story screen has no follow-up questions, so the message had no trigger. Dropped for the beta on November 23 (Steve). Needs careful wording, country-specific numbers and review before it comes back.
- **A Share Page that opens like a sunset:** the photo warms from dusk to full color when a friend opens the link.
- **Continue with Google** (added November 28): one-tap sign in and sign up on the Sign in screen, below email and password. The code is ready; Steve registers Sunset Soul with Google (free) and adds the keys. Showing the Sunset Soul name and logo on Google's screen needs a brand check of about 2 to 3 business days. Setup steps are in `sunset-soul-build-spec-sign-in.md`.
- **Sunrise filter** (added November 29): a way to see only sunrises in the Journal. Left out of the MVP on purpose: a Sunrises chip beside With people and Pure sky was drawn and rejected, because it puts sunrises on the same level as the people choices (PRD 6.11d). When it comes back: a quiet text link under the filter, **"Show only sunrises (2)"**, shown only to people who have saved sunrises; when it's on, it reads "Showing sunrises only · Show all", and it works together with With people and Pure sky, in both Stories and Photos. Bring it back if the MVP shows a real share of entries are sunrises, or people ask for it. Every entry is already labeled, so no reprocessing is needed.
- **Sunrise story prompts** (added November 29): when the entry is a sunrise, the story box hint changes to a morning one, such as **"What got you up this early?"** (the usual hint is "Where were you, and what made you stop to take this?"). Seen only by people who save sunrises. In the MVP, the AI story ideas under Need ideas? already fit a sunrise (PRD 6.11e); this adds sunrise-specific wording to the hint itself.

---

## Releases A–C: friends, the map, and the bucket list
**Decided November 24, 2026:** comes after the MVP and before the Live Map, split into three releases so each ships something people can use and we can learn before building the next.

**Release A: Friends become users (first)**
- **Step 1, "Claim your sunsets," and Step 2, "Send one back"** (details under "From friends to a family circle" below)

**Release B: Your Sunset Map (second)**
- **Your Sunset Map, people first** (details below), including **sunrise counts and sunrise pins** for people who have saved sunrises (added November 29)
- **We found your sunsets, simple version:** pick many old sunset photos at once; they land with real dates and places, AI titles and Wow lines, so the map is full on day one. Without it, the map starts empty. Each one can get a story later, and the app gently invites it ("Add the story behind this one?"). (The full version, where the app finds them for you, is under "When it's a native app".) Each photo gets its Sunrise or Sunset label from its time and place, as in PRD 6.11.
  - **Limit: 10 past sunsets per person for now** (decided November 24), to keep AI costs down (each photo gets an AI title and Wow score). The limit is a setting the team can raise later without new building. It applies only to adding photos in bulk; adding sunsets one at a time works as it does today.
  - The screen says how many are left ("Add up to 10 of your favorite past sunsets"), so nobody is surprised.
- **Jump to:** a button in Photos that lists years and months, needed once people add old photos in bulk.
- **Celebrations** (details below)
- **Map share card** (details below)

**Release C: Bucket List and trips**
- **Sunset Bucket List** (details below)
- **Trips** (details below)
- **Share several sunsets at once:** pick a few in Photos (say, five from one trip) and send them together, each with its story. (Sharing a set by person is already in the MVP as Sunsets with [Name]; this is the free-choice version.)
- **Transparent sticker** version of the map numbers.
- Trips, the sticker and share several at once are the easiest to push later if Release C needs trimming.

**Not in Releases A–C:** Same Sky and two-person maps (they need the family circle, Release D), and anything that needs the native app.
**Timing:** let the MVP run first and check the main test (are photos with people shared more?). A yes is strong evidence for a people-first map.
**Already in place:** the MVP saves place details with every entry (PRD 6.3) and the Sunrise or Sunset label (PRD 6.11), so Release B won't need to reprocess old sunsets.

### Your Sunset Map (a personal map of every sunset you've seen)
Inspired by Been, an app that fills in a world map with the countries you've visited. Sunset Soul borrows the map and the satisfying numbers, but **not the focus on travel.** Been is about how many countries you've been to. Sunset Soul is about **the sunsets you've shared with the people in your life.** The map should feel like "every place we've watched the sun go down together," not a travel scoreboard. Each pin holds the photo and story behind it, which Been can't do.

**Where it lives**
- The bottom bar grows from Journal · You to **Journal · Map · You**. The Map tab opens on **My sunsets**. When the Live Map arrives (Phase 6), a switch at the top adds **Everyone**, so one tab does both jobs.

**People come first (decided)**
- The map uses the same filter as the Journal: **All · With people · Pure sky** (sunrises and sunsets together; if the sunrise filter under Soon after launch exists by then, the map uses it too). Choosing **With people** shows the name chips ("Steve 23", "The grandkids 12"), and tapping one shows only the sunsets with that person on the map.
- **Your sunset people:** under the headline numbers, a row of the people you've watched the most sunsets with, each with a count. Tapping a person opens Sunsets with [Name], including its map view.
- Pins for sunsets with people have a small marker (for example, a tiny figure), so the shared moments stand out at a glance.

**The map**
- Each saved sunset with a place is a pin showing a small round photo. Tapping it opens Entry Detail, with its story and the normal **Share** button (photo, title and story, as in PRD 6.6).
- **Sunrise pins** (added November 29): sunrises get a small sunrise marker on the pin (the same sunrise line icon used on Entry Detail), so mornings stand out from evenings. Uses the existing colors, never a new accent. Only people who have saved sunrises see any.
- Zoomed out, nearby pins group into one bubble with a count ("12").
- Pins sit at the exact spot, because only the owner sees this map.
- Filter: **All time · This year**, alongside the people filter above.
- Sunsets with no place still count in the totals. The app gently asks "Where was this?" so they can join the map.

**The numbers**
- **Headline: sunsets, sunsets with people, and places:** **"128 sunsets · 42 with your people · 34 places."**
- **What counts as a place: cities and named locations** (decided). A place is either a city or town, or a named spot such as a park, beach or landmark (for example, Sequoia National Park or Torrey Pines).
- **Each sunset counts toward one place:** the named spot if the photo was taken in one, otherwise the city or town. A sunset at Torrey Pines counts as Torrey Pines, not also as San Diego, so nothing is counted twice.
- The app suggests the place name from the photo's location using map data, and the user can change it (the same **Change** used on the New sunset screen). Personal spots the map doesn't know ("Grandma's lake house") can be typed in.
- **States and countries: shown, but not a focus** (decided). They appear quietly in the places list (tap the headline to see places grouped by state and country, with a small count such as "9 states · 3 countries"). They are not in the headline, and there are no region tabs or "% of the world".
- **Build note:** the place name, city, state, country and map location are saved with every entry from the MVP on (PRD 6.3).
- Numbers only go up.
- **Sunrises counted separately** (decided November 29, 2026; replaces the November 24 decision "Sunsets only: sunrises aren't counted or promoted"). For people who have saved sunrises, the headline adds them after sunsets: **"128 sunsets · 12 sunrises · 42 with your people · 34 places."** People with no sunrises see the headline exactly as above, with no sunrise number. "With your people" and "places" count sunrises and sunsets together. Uses the label from PRD 6.11.

**Celebrations**
- **People moments first:** "Your 10th sunset with Steve," "Your first sunset with the grandkids this year."
- **"New place!"** the first time a sunset is saved at a new place. Kept small; no special fanfare for a new country.
- **Milestones** at 10, 25, 50, 100, 250 and 500 sunsets.
- Warm and brief. **No streaks:** missing a cloudy week should never feel like failing.

**Fill the map on day one**
- Pairs with **We found your sunsets** (simple version). An empty map gives nobody a reason to come back; a map with 40 pins does. (Been's empty state, a gray map and a row of zeros, is the example to avoid.)

**Share your map**
- A share card in Stories size: **"128 sunsets · 42 with the people I love,"** the map, and the user's best sunset photo.
- **No names on the share card** by default, since it may be posted publicly (names stay private, PRD 6.10).
- The photo defaults to one **without people**, for the same reason; the user can change it. **Never a photo of children.**
- The map on the card is zoomed out, with no exact pins. No score.
- The card comes with a link to a **map page** for friends: the pins, and tapping one shows that sunset's photo, title and story (and the voice if the user chose to include it), with the usual reactions. The story travels with the map.
- Before sharing, the user can leave out any sunset from the map page, like the review step for sets (PRD 6.10d).
- A **transparent sticker** version of the numbers, to lay over a Stories photo (Been does this well). Release C.

**Sunsets with [Name] on the map (Compare)**
- **Works by the names the user adds to photos, private to the user** (decided). No friend list needed. This is the heart of the map.
- On Sunsets with [Name], a map view: **"You and Steve: 23 sunsets · 6 places."**
- Can be sent to that person as a link, the same way as "Send Steve all your sunsets together": **"Every place we've watched the sun go down."** Each sunset on it shows its photo, title and story.
- Later, with the family circle (Release D): two people's maps shown together.

**Trips**
- Sunsets saved close together in time, away from the user's usual places, group into a trip automatically: **"Maui, June 2026 · 7 sunsets."** The trip shows who was there ("with Steve and the grandkids"). The user can rename a trip or split it.
- A trip can be sent as a set, like Sunsets with [Name], with each sunset's story. Release C.

**Open questions**
- **Map service:** use what Steve already has (decided November 24). Today place names come from GeoNames (towns of 1,000+ people) in the app's own database, so no location is sent to an outside service; landmark names can come later with the Phase 6 map provider (Steve's November 20 decision). To confirm with Steve: how parks, beaches and landmarks (Torrey Pines, Sequoia National Park) get named, and the cost as usage grows.
- How the app tells which places are "home" for trips (likely the place with the most sunsets).
- The exact marker for pins with people, and how it sits alongside the sunrise marker when a sunrise has people in it.

### Sunset Bucket List
**Decided November 24, 2026:** suggestions to get started, plus places the user adds. Because people live in different places, everyone's list will be different. It also gives people a reason to open the app when they *aren't* watching a sunset: planning a trip, dreaming, or saving a spot a friend mentioned.

**Suggestions**
- **Near you:** spots within a few hours' drive of the user's home area, suggested by AI and checked for accuracy (for Carlsbad, for example: Sunset Cliffs, La Jolla Cove, Torrey Pines).
- **Iconic sunsets:** a list chosen by the Sunset Soul team (Key West, Santorini, the Grand Canyon, Maui, and others).
- **Themed lists:** Over the ocean, Mountains, Deserts, National parks, Big cities. Tap the ones you like; skip the rest.

**Add your own**
- Type a place or drop a pin on the map, for personal spots no list would know ("the dock at Grandma's lake house").
- Optional note on why it matters ("For our 40th anniversary").
- Optional names, using the Sunsets Together name chips ("Someday with Steve").

**Checking it off (the payoff moment)**
- When the user saves a sunset near a bucket list spot, the app asks: **"Is this your Key West sunset?"** One tap moves it from **Someday** to **Seen**, with the photo on it.
- On the map, Someday spots are outlined pins and Seen spots glow with their photo.
- A running count: **"4 of 12 seen."**

**Sharing**
- A **"My sunset bucket list"** share card.
- Later: friends can suggest a spot for the user's list from the Share Page.

**Open questions**
- How close counts as "at" a spot (start around 10 miles; adjustable).
- How "Near you" suggestions are reviewed for accuracy before they're shown.
- Bucket lists are private by default unless shared (assumed; confirm).

---

## Phase 6: Live Map
- **Live Map and "Post to map."** Comes after Your Sunset Map. The Map tab (Journal · Map · You) opens on My sunsets, with a switch to **Everyone** for the Live Map. New sunset stays at the top of the screen.
- **People check before posting:** photos with people stay off the public map by default, and photos of children are never allowed (PRD 6.10).
- **Sunrises on the Live Map** (added November 29): posted sunrises show the same small sunrise marker as on Your Sunset Map (PRD 6.11), so the map shows both ends of the day around the world.
- **Community voting** that keeps great sunsets on the map longer, and **a community score** alongside the automatic one.
- **Look-alike sunsets on the Live Map** (public posts only; uses the photo fingerprints from Release E, so it may arrive later).
- **Tonight's Sunsets, everyone** (added November 29; step 2 after the circle version in Release D): the worldwide version of the daily gallery. Everyone's sunset from tonight, one per person, shown in the order evening reaches each place, so the gallery "follows the sun" from east to west. Could be the daily view of the Live Map rather than a separate feature: the map shows where tonight's sunsets are, the gallery shows them together. Uses the general area, never the exact spot; public photos go through the safety check and the people check above. Not ranked. Only once there are enough users that the gallery feels full every night.
- **Levels on the Live Map** (added November 30): Extraordinary and Once in a Lifetime sunsets stay up longer than the default window (replaces the "high composite score" rule in PRD 6.7). Needs the rarity levels (PRD 6.4).

---

## From friends to a family circle (Steps 1–2 in Release A, Step 3 in Release D)
**Decided November 24, 2026.** Sharing with family and friends is the heart of the app. Today friends can view, react and add to the story without becoming users. This path turns people who *receive* sunsets into people who *keep* their own: a ladder where each step gives a friend a reason to come one step closer. **Steps 1 and 2 are built in Release A**, since they need no friend list. **Step 3, the Family Circle, is proposed Release D** (the in-app friend connection, Phase 2 in the PRD).

**Two principles**
- **Friends can always react without the app.** Joining is a bonus, never a gate; not everyone in the family will download an app.
- **Invite at emotional moments, not with pop-ups.** "You're in this sunset" and "Send one back" feel like invitations. "Download our app!" feels like an ad.

**Step 1: "Claim your sunsets" (the biggest lever; Release A)**
- Builds on personal links (PRD 6.10g), which already know who's in a photo.
- On Steve's Share Page: **"Steve, you're in 8 of Louise's sunsets. Start your own sunset Journal and they'll be waiting for you."** This replaces the plain "Start your own sunset Journal" link on personal links.
- When Steve joins, the sunsets he's in appear in his new Journal **with Louise's story and what he added to the story, together**, **only those Louise has shared with him.** Louise's original stays hers; Steve's copy shows "Shared by Louise."
- **Louise is told (decided):** a warm notice, not "claimed": **"Steve started his Journal with 8 of your sunsets together."**
- **Steve's copies stay (decided).** If Louise later stops sharing or deletes her own sunset, Steve keeps his copy. Once shared, it's his memory too, like giving someone a printed photo. Steve can delete his own copies; Louise can't delete them for him.
- **No extra warning when sharing (decided):** people already understand that sending something to someone means sending a copy.
- Why it works: most apps make new users start from zero. Steve arrives with a Journal already full of his own memories.
- **Open questions:** how Steve's account is matched to the name on Louise's photos (likely through the personal link he signs up from); details are in the Friends Become Users PRD. Decided November 29 (replacing November 24): after Steve joins, each new sunset Louise shares needs one tap, **Add to my Journal**, to copy it into his Journal. Decided November 24: his copies carry the general (town-level) location for his own Sunset Map.

**Step 2: "Send one back" (Release A)**
- On the Share Page: a card headed **"Send Louise a sunset"**, with the line "With the story behind it." and the main button **Choose a sunset photo**. It stands out from the rest of the page: two tilted photo prints (Louise's sunset and an empty one with a plus sign and "Your sunset") and a warm peach outline. Once the friend has sent their reaction, this is the one main button on the page. The friend adds a photo **and its story, typed or spoken**, with no account (reusing Add to the story, PRD 6.10e). Sunrises are accepted too (PRD 6.11e).
- Louise sees it in From your friends, photo and story together, and can react to it.
- The friend then sees **"Want to keep this one? Save it to your own Journal,"** a natural, no-pressure moment to sign up.
- Turns a one-way share into a back-and-forth, which keeps both people coming back.

**Step 3: Family Circle (once both people are users; proposed Release D)**
- When someone you've shared with joins: **"Steve joined Sunset Soul. Add him to your circle?"**
- A small, private circle of family and close friends, not a public social network. Sunsets posted to the circle appear for everyone in it, without sending links one by one.
- Names stay private by default, and no face recognition, as in PRD 6.10.

**What the family circle unlocks**
- **Tonight's Sunsets, your circle** (added November 29, decided by Louise; step 1 of 2): a daily gallery of the sunsets your family and friends posted this evening, inspired by BeReal (everyone posts at the same moment each day). Here the moment is "tonight's sunset," at different times in different places. Each person posts one sunset per day; the gallery fills in as evening reaches each person's town and resets the next day. Works with a small circle, so it can come long before the public version (Phase 6). Ideas to decide when it's designed:
  - **Post yours to see everyone's** (BeReal's trick), or let people peek at a few first if that feels too strict for our audience.
  - A nudge at the person's local sunset time ("The sun sets in 20 minutes"), using sunset reminders (PRD 6.8).
  - **No streaks and no guilt** for missed nights. **Not ranked:** every sunset counts the same. An Extraordinary sunset in the circle could get a small spotlight (rarity levels).
  - **Related:** "Where are you at sunset?" (under "When it's a native app") is a separate feature for people who aren't near a sunset. Its photos don't appear in Tonight's Sunsets.
- **Same Sky:** when two connected people save a sunset on the same evening in different places, the app shows them side by side: **"Same night, 1,000 miles apart."** A strong hook for families who live apart. (Fits naturally inside Tonight's Sunsets.)
- **A family sunset map** and **two-person maps** (your map and Steve's together).
- **"Our sunsets" shared albums** that everyone on a family trip adds to.
- **Friends tab:** every reaction and note across all your shared sunsets in one place, newest first. The bottom bar becomes Journal · Map · Friends · You.
- **Reply to a friend's reaction.**
- **Notifications** when a friend reacts and the **home-screen widget** (both work best in the native app).

**How we'll know it's working**
- The PRD already tracks "Start your own sunset Journal" taps. Compare the rate for people named in a photo with other friends. If Step 1 works, named people should join at a much higher rate.
- For Step 2: how often friends send one back, and how many of them then save it to their own Journal.

---

## When it's a native app (App Store and Google Play)
Sunset Soul is a web app for the MVP. These features need, or work much better in, a native phone app. In Steve's plan this is Phase 9 (a native shell around the web app, after the beta) and, only if needed, Phase 10 (fully native apps).
- **Photos save to the phone automatically:** every photo taken in the app is copied to the phone's photo library, with no extra step (the phone asks permission once). In the MVP, photos taken in the app stay in the Journal; a "Save to your photos" step after every photo was tried and dropped on November 22 because it slowed people down.
- **"From today" photo strip:** at the top of the New sunset choose-a-photo step, a row of photos taken in the last few hours, so someone who just took ten shots of tonight's sunset can tap the best one without searching.
- **We found your sunsets, full version:** the app finds the sunsets in the camera roll for you. (The simple pick-many version is in Release B.)
- **One-tap Instagram, Snapchat, TikTok and Facebook buttons** on the share panel.
- **Sunset reminders** that work reliably (PRD 6.8; on a web app they need the app installed to the home screen on iPhone).
- **Sunrise reminders** (added November 29): an optional morning reminder ("Sunrise in 20 minutes"), **off by default** and turned on in Settings, next to sunset reminders. Could pair with the forecast idea below, so it only wakes people when the sky looks promising.
- **Golden-hour daily moment:** a nudge to capture tonight's sunset (BeReal-style), possibly saying whether tonight's sky looks promising ("Worth stepping outside"). Pairs with Tonight's Sunsets (Release D).
- **Notification when a friend reacts.**
- **Home-screen widget** for a close circle (Locket-style).
- **Continue with Apple** (added November 28): added when we decide to build the phone app, since it needs the $99-a-year Apple Developer Program, which the App Store needs anyway. Apple's sign-in key must be renewed at least every 6 months, ideally automatically. Setup steps are in `sunset-soul-build-spec-sign-in.md`.
- **"Where are you at sunset?"** (added December 27, 2026): details below.

### Where are you at sunset?
**Added December 27, 2026, by Louise.** A reminder goes out around sunset, and people snap a photo of wherever they are and share it with family and friends. No sunset needed: dinner, a soccer game, the dog on the porch.

**Why:** people don't photograph sunsets every day, so the app isn't top of mind. But the sun sets every day, for everyone, even when it's cloudy or they're indoors. Inspired by BeReal (one daily alert, everyone posts), with a moment that already means something instead of a random one.

**Decided**
- **Waits for the native app,** because it depends on a reminder. No email reminders.
- **Time window: 30 minutes before sunset to 30 minutes after,** at the person's own location.
- **Live photos only:** taken in the app during the window, not chosen from the photo library.
- **How often is the person's choice: every day, weekends or Sundays.** It starts on Sundays.
- **Shared with family and friends.**
- **Kept apart from sunset posts:** these photos don't go in with people's sunsets, including on Explore. The one exception is a real sunset the person chooses to save (next line).
- **A real sunset can go in the Journal:** if the photo turns out to be a gorgeous sunset, the person can save it to their Journal with one tap. From then on it's a normal sunset entry.
- **Photos fade unless saved:** there's no separate album in the app. A **Save to your photos** option puts the photo in the phone's own photo library. If it isn't saved there (or to the Journal, for a sunset), it fades and is deleted.
- **Family and friends can save it too:** anyone the photo was shared with can use **Save to your photos** before it fades, not only the person who took it.

**Proposed (to confirm when it's designed)**
- Reminder 20 minutes before sunset: **"Where are you at sunset? The sun goes down at 4:52."**
- If someone misses the window: "See you at the next sunset." They can still see everyone else's photos.
- No streaks, countdown or guilt, as with Tonight's Sunsets.
- No rarity level, and these photos don't count toward sunset totals or Your Sunset Map.
- Photos fade after one day.
- A gentle note before a photo fades, so nobody loses one by surprise: "This photo fades tonight. Save it to your photos?"
- Saving to the phone is a choice here, so these photos are an exception to "Photos save to the phone automatically" above.
- Photos from the same evening shown side by side (a kitchen in Chicago beside a beach in Carlsbad), like Same Sky.

**Needs first:** the native app (reminders) and the Family Circle (Release D), so there's a private place to share.

**Reminders before the native app (for Steve)**
- The web app could send phone notifications, but on iPhone only after the person adds Sunset Soul to the Home Screen, opens it from that icon, and allows notifications. Android doesn't need the Home Screen step. Fine for a small test with a few beta testers; too many steps for most people.
- Text messages: not recommended. They need sender registration, monthly and per-message fees, and each person's phone number and permission.

**Try it first, with nothing to build:** a group text with 5 to 8 family members and friends. Send "Where are you at sunset?" with a photo each evening for a week, then only on Sundays for two weeks. If people still reply in week three, it's worth designing.

**Open questions:** none for now. The items under Proposed get confirmed when it's designed.

---

## Release E (proposed): Finding your sunsets and looking back
Most valuable once Journals are large. Uses the photo and story "fingerprints" (optional in the MVP, PRD 6.10a), plus dates, places and names.

**Finding**
- **Ask your Journal:** search in everyday words ("the beach with the grandkids", "after Dad's birthday").
- **More like this:** a row of similar sunsets on Entry Detail.
- **Pick the best one:** suggest the best of several nearly identical shots.
- **Automatic collections:** by sky (On fire, Pastels, Stormy, Last light), by place (Ocean, Mountains, Desert, City), by people moment (Silhouettes, Family, Just the two of us, Kids, Pets) and by trip.
- **Same spot over the years:** every sunset from one favorite place, side by side.
- Never: face recognition or face fingerprints.

**Looking back**
- **On this day:** "A year ago today…" memories of past sunsets. (Works sooner for people who added old photos in Release B.)
- **Season recaps:** a look back at a season's sunsets (Spotify Wrapped-style), including "Your sunset people this summer" and the map filling in over the year. A year-end recap is a natural December share.

**Scoring**
- **Weighted or trained scoring** once there's enough real data.

**Rarity levels, later** (added November 30, 2026; the MVP part is in PRD 6.4 and `sunset-soul-prd-rarity-levels.md` section 4.2)
- **Your collection:** "1 Once in a Lifetime · 4 Extraordinary · 18 Special" at the top of the Journal or on the You screen; tap a level to see those sunsets. Everyday isn't counted. Better once people have 20 or more sunsets.
- **Levels on the Share Page and share images:** the mark only for Extraordinary and Once in a Lifetime, so it reads as "look at this one!", never as a grade; the owner can turn it off before sharing. Decide after seeing whether owners care about levels.
- **Sunsets with [Name]:** "You and Steve: 23 sunsets · 2 Once in a Lifetime."
- **Your Sunset Map:** Once in a Lifetime pins glow slightly brighter (Release B, if levels are built by then).
- **Recaps and On this day:** "Your 3 Once in a Lifetime sunsets of 2026."
- **Rewards and keepsakes:** your first Once in a Lifetime earns a free print; the year's sunset book opens with them.
- **Ideas parked during the rarity discussion (November 29):** Pick your favorite (choose between two of your own sunsets to build a personal Top 10), Sunset of the Day (a few featured, never ranked; needs many users), a sunset forecast ("Tonight could be a good one"), and scoring places ("Torrey Pines: Rare sunsets 1 in 4 nights in winter").

---

## Not yet scheduled
Good ideas without a phase yet. Revisit after the MVP results.
- **Several photos per sunset** (a carousel).
- **Rare Sightings badges:** "Sun rays", "Alpenglow", "Green flash" and others, with a collection in the Journal. Could sit beside the rarity level mark (PRD 6.4).
- **Bookends** (added November 29): when someone saves a sunrise and a sunset on the same day, or on the same trip, the app shows them as a pair ("Sunrise to sunset, Maui"). Could become a Rare Sightings-style badge or a small celebration. Only for people who save sunrises.
- **Public story feed** (Phase 2 in the PRD; after the family circle, if at all).

**Keepsakes and business** (no longer tied to the holidays, decided November 24)
- **Gift a sunset:** send a sunset as a card on a chosen date (anniversary, birthday, a hard day), with a personal message.
- **Afterglow keepsake:** save the photo, story, reactions and what friends added as one keepsake page. (Afterglow is the internal name; in the app the screen is "From your friends".)
- **Sunset books:** printed books of a year's sunsets, with stories and what friends added beside each photo. Also calendars and prints. The year's map could open the book.
- **Premium tier** and **brand partnerships** (travel, wellness, mindfulness).

---

## Never
- Face recognition or face fingerprints, at any stage (PRD 6.10).
