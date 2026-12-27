# Sunset Soul: Plan for Explore, new reactions and notices
**Status:** Approved by Louise, December 26, 2026. For Steve to review.
**For:** Steve, or Claude Code working in this repo
**Designs:** Journey K (16 screens, dark and light), pictures k01 to k16 in `design/screens/` (listed in `design/screens/README.md`). Live version: https://claude.ai/artifact/XCsz8MDaV7vdQPb6UM5Wd2
**Requirements:** MVP PRD 6.14 (Explore), 6.9a (reactions) and 6.9b (knowing when someone responds)

## The idea
**Explore** is a new page where people on Sunset Soul can see sunsets that others have chosen to post, read the stories behind them, and add their own. It gives people something new to look at each time they open the app, and a reason to post.

Sharing with family and friends stays the heart of the app. Explore sits beside it.

Two smaller changes come with it: reactions become emoji with words, and people find out when someone responds.

## Suggested build order
The fix for two pictures in a text message (issue #73) comes first. Then:
1. **New reactions** (K9): a small change to the Share Page.
2. **Knowing when someone responds** (K6 to K8). It shares its notice cards with "Louise is told" in Friends Become Users (Phase 4g, step 4).
3. **The FAQ page, and ways to reach it and the homepage from the app** (L1 and L2; MVP PRD 6.13c). The FAQ is already specified in `sunset-soul-build-spec-seo-aeo.md`, Part 2.
4. **Explore** (K1 to K5 and K10 to K16).
5. **The rest of Friends Become Users.**

Steps 1 to 3 matter most before the first friends try the app.

## Decided
- **Start with a simple page of photos,** newest first. The globe comes later.
- **Photos stay up.** No time limit until there are enough photos to need one.
- **Only people signed in to Sunset Soul can see Explore.**
- **Posting is its own button,** separate from Share.
- **Reactions become emoji with words,** and the page makes it clear that you tap them. This replaces the earlier "no emoji" decision for reactions.
- **No reminder emails in the beta.** The two friend emails already planned stay: "Steve started his Journal" and "Steve sent you a sunset".
- **Reactions on Explore show how many people reacted, never who,** to everyone, including the person who posted.
- **Louise and Steve check reports within a day.**
- **Photos of children:** AI checks each photo, and the person confirms when there are people in it.

## New reactions (K9 and K2)
- The same four, with the words always showing: 😮 Wow, 🌅 Wish I was there (and "I was there!" on personal links), ❤️ Love this!, 🤗 Sending hugs.
- Heading: **"Tap to let Louise know you saw it"**, then "Choose one or more."
- When tapped: peach fill, a checkmark, and the count goes up.
- **Share Page:** "Got it. Now tap **Send** below." Friends still tap Send.
- **Explore:** "Got it. Tap again to undo." The reaction counts right away, with no Send button.

## Knowing when someone responds (K6 to K8)

**In the app,** for reactions and replies from friends, and reactions from Explore:
- A dot on the Journal tab when something new has come in (shown on K1).
- A card at the top of the Journal, such as "Steve loved your sunset" or "3 people on Explore reacted". **See it** goes straight there.
- A "New reaction" tag on that sunset until it's opened.

**By email,** only for people who say yes:
- After someone shares a sunset for the first time, the app asks **"Want an email when someone responds?"** with **Yes, please** and **No, thanks**. Nobody gets these emails without saying yes.
- One email a day at most, however many people respond, with a link to turn it off. The choice can be changed on the You screen.
- Only for family and friends they shared with. Explore reactions never send an email.

**Later, with the phone app:** notifications on the phone.

## Explore

**Looking (K1, K2, K10, K16)**
- A new tab in the bottom bar: **Journal · Explore · You**. The app still opens on the Journal.
- Under the title: "Sunsets people chose to post, and the stories behind them." ("Post", not "share", because Share means family and friends.)
- Each sunset shows the photo, first name, town, date and title, then the first lines of the story. Tap to see it all.
- **Ten at a time,** then a **Show more sunsets** button. Opening a sunset and going back keeps your place.
- **The list has an end:** "You've seen them all. What did your sunset look like this week?" with a **New sunset** button. The same question is under every opened sunset.
- Nothing goes on the photo, and no level or score is shown. No comments and no followers.
- A new person's empty Journal gets a link: "See sunsets from other people".

**Posting (K3, K4, K5, K11, K12)**
1. Open a sunset in your Journal.
2. Tap **Post to Sunset Soul**, a quieter button under Share. Under it: "Everyone on Sunset Soul can see it."
3. Choose whether to include the story, and check how it will look. The app asks every time, and nothing is chosen to start.
4. Tap **Post**.
5. If AI sees people in the photo, one more check: "There are people in this photo." The person confirms there are no children in it. The box starts unchecked, and Post works once it's checked.

To take it down, tap **Remove from Explore**. The sunset stays in your Journal.

## Keeping it safe and private
- Everything stays private unless the person posts it.
- Show the first name and town only, never the exact location or the names added to a photo.
- Only written stories can be posted for now, not voice recordings.
- **Photos of children are never allowed.** AI holds back any photo that may show a child (K12). If that's a mistake, the person can ask Louise and Steve to look again.
- **Sunsets shared by a friend** can't be posted. Only the person who first saved it can.
- Every photo must pass the app's sunset and safety check before it appears. When one doesn't pass, the person sees K12 with its own reason.
- **Report and Block** open from the three dots on a sunset (K13 to K15). A reported sunset is hidden from the person who reported it right away. Blocking works both ways on Explore, and the other person isn't told.
- **For Louise and Steve only:** a plain list of reports and "look again" requests, where they can hide or keep a post. No design needed.

## Build notes (suggestions for Steve; change as you see fit)
- **Reaction kinds don't change** (`wow`, `wish`, `love`, `hugs`), only how they look, so past reactions carry over.
- **People check:** `entries.has_people` already exists. The **child check is new.** If it can't run, or isn't sure, hold the photo back.
- **Friends' copies** (entries with `copied_at`) don't get the Post button.
- **The reply email is a yes/no choice that starts as no.** Keep it separate from the setting for the two friend emails, which start as on.
- **Deleting** a sunset or an account removes it from Explore. Include posts and Explore reactions in Download your sunsets.
- **Analytics (PostHog):** Explore opened, sunset opened, Show more tapped, posted (with or without the story, with people or not), held back (with the reason), removed, reported, blocked, new sunset started from Explore, email question answered (yes or no).

## Before friends see Explore
- Louise and Steve post 20 to 30 of their own sunsets, from different places.
- Update the privacy policy and terms on the day Explore goes live. The wording is in `sunset-soul-privacy-updates.md`.
- Change the FAQ answer to "Is Sunset Soul a social network?":
  > No. Sunset Soul has no followers and no comments from strangers. Your sunsets are private unless you choose to share them. You can also post one for everyone on Sunset Soul to see.

## How we'll know it's working
- How many people open Explore, and how many come back to it
- How many post a sunset
- How many save a new sunset after visiting Explore
- How many people say yes to the email, and how many open the app from it

## Later
- A **Stories | Photos** switch on Explore, like the Journal's, at around 50 sunsets
- The globe, once there are photos from many places
- A time limit on photos, once there are enough to need one
- Reminders, with permission
- Saving a place to a Sunset Bucket List, and sending someone's sunset to a friend

## Questions for Steve
1. Does the build order work for you?
2. How reliable can the child check be, and what would it cost per photo?
3. How long do you expect each of the first four steps to take?
