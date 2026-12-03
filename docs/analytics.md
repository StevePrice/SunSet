# Analytics (Phase 7a)

PostHog, sent from the server only (`apps/web/src/lib/analytics.ts`). No script in the browser, no
analytics cookie, nothing for ad blockers to block, so the numbers are complete.

**What's sent:** an event name, an opaque id, and yes/no facts or counts. **Never** a name, email,
story, title, place, location, photo or recording. Events from headless Chrome (our smoke tests) and
link-preview bots are skipped. Without `POSTHOG_KEY`, nothing is sent.

## Set up (once, owner)

1. Create a PostHog Cloud project (free tier). US or EU: pick EU if most beta testers are in Europe.
2. Project settings → copy the **Project API key** (starts `phc_`).
3. Add it to the staging Worker:
   ```sh
   cd apps/web
   npx wrangler secret put POSTHOG_KEY          # paste the phc_ key
   npx wrangler secret put POSTHOG_HOST         # only for an EU project: https://eu.i.posthog.com
   ```
   Secrets take effect at once; no deploy needed.
4. Save a sunset on staging and check it appears in PostHog → Activity within a minute.
5. In PostHog project settings, turn **off** session replay, autocapture and heatmaps (we don't send
   browser events, so they'd only be noise) and set **Discard client IP data** on.

## The dashboard

`scripts/posthog-dashboard.mjs` builds the **Sunset Soul — PRD metrics** dashboard: one SQL insight
per metric in the table at the end of this file, plus 4f-4/4f-5 counts and weekly activity. Run it
again after changing a query; insights are matched by name and updated. It needs a personal API key
(PostHog → Settings → Personal API keys; scopes `query:read`, `insight:write`, `dashboard:write`,
this project only), never the `phc_` project key. `--check` runs the queries and prints the
results without saving; `EXCLUDE_IDS` leaves out test accounts. Instructions are at the top of the
script.

## Events

| Event | Id | Properties |
|---|---|---|
| `signed_up` | user | `from_share` (came from "Start your own sunset Journal" on a share page in the last day), `from_invite` (opened an invite link), `from_home` (tapped Start your own Journal on the homepage), `utm_source`, `utm_medium`, `utm_campaign` (from a homepage campaign link in the last day, or null). If they visited the homepage, the visit is linked to the account first (`$identify`), so funnels from `home_viewed` work |
| `home_viewed` | homepage visitor id (`home-…`, a random id in a cookie) | `utm_source`, `utm_medium`, `utm_campaign` (from the link, or null), `referrer_host` (the linking site's host only). Sent by the page once it has loaded; not for signed-in people (they go to their Journal) or bots |
| `home_signup_tapped` | as above | `from` (`hero` or `closing`), the UTM values from the campaign cookie |
| `entry_saved` | user | `entry_id`, `has_location` |
| `story_saved` | user | `entry_id`, `has_people`, `people_count`, `has_story`, `has_voice`, `first_story`, `words` (a range) |
| `story_polished` | user | `entry_id`, `style` |
| `names_added` | user | `entry_id`, `names` (how many, never the names) |
| `journal_filtered` | user | `show` (`people` or `pure`), `view`; only when a filter is picked, not on plain visits |
| `entry_shared` | user | `entry_id`, `share_id`, `has_people`, `people_count`, `has_story`, `has_voice`, `personal` (a link for someone named in the photo), `include_voice` (every Share tap) |
| `share_page_viewed` | friend's visitor id, or a random one | `share_id`, `entry_id`, the people/story facts, `returning_friend`, `personal`, `voice_included` (not the owner, not bots) |
| `share_signup_tapped` | as above | `share_id` |
| `reaction_received` | friend's visitor id | `share_id`, `entry_id`, `kind`, `personal` (`wish` on a personal link is "I was there!"), the people/story facts |
| `note_received` | friend's visitor id | `share_id`, `entry_id`, the people/story facts |
| `story_added` | friend's visitor id | `share_id`, `entry_id`, `spoken` (a recording is kept with it), `personal`, the people/story facts. Sent when a friend taps Send on Add to the story (4f-4), including changes |
| `set_shared` | user | `set_id`, `sunsets` (how many in the set), `left_out` (unchecked on review), `include_voice`, `new_set` (false when sharing again changes the same link). Sent on Share N sunsets (4f-5) |
| `set_page_viewed` | friend's visitor id, or anonymous | `set_id`, `sunsets`, `returning_friend`, `voice_included` |
| `set_reaction_received` | friend's visitor id | `set_id`, `kind` (`wish` is shown as "I was there!": a set is always for the named person) |
| `set_note_received` | friend's visitor id | `set_id` |
| `share_signup_tapped` from a set | friend's visitor id, or anonymous | `set_id`, `set: true`, `personal: true` |
| `sky_moment_set` | user | `entry_id`, `sky_moment` (`sunset` or `sunrise`), `source` (`time`, `person` or `default`). On every save (6.11) |
| `sky_moment_changed` | user | `entry_id`, `sky_moment`. When the switch is changed on Edit |
| `invite_card_shown` | user | none. The first time the one-time invite card shows on From your friends (6.12d) |
| `invite_card_dismissed` | user | none |
| `invite_shared` | user | `where` (`you_screen` or `card`). After the share menu sends it, or the invite is copied |
| `level_revealed` | user | `entry_id`, `level` (0 Everyday … 3 Once in a Lifetime), `lifted_by_moment`. Once per level rise, when Entry Detail shows it (rarity levels) |
| `first_level_line_shown` | user | `entry_id`, `level`. "Your first Special sunset" (once per person) |
| `special_moment_link_tapped` | user | `entry_id`. "Was this a special moment?" |
| `special_moment_added` | user | `entry_id`, `via` (`typed` or `spoken`), `words` (a range). Add to my story in "What made it special?" |
| `special_moment_removed` | user | `entry_id`. Remove this moment, in Score details |
| `once_checked` | user | `entry_id`, `where` (`sheet`: the checkbox; `score_details`: the link) |
| `once_called` | user | `entry_id`, `where`. The person called it Once in a Lifetime |
| `once_undone` | user | `entry_id`. "Undo, go back to …" |
| `how_levels_link_shown` | user | `entry_id`. The quiet link on a person's first 3 sunsets |
| `how_levels_tapped` | user | `entry_id`, `where` (`first_level`, `quiet_link` or `score_details`). Opens the sheet, so this is also "opened" |
| `score_details_opened` | user | `entry_id`. The Score details row opened (by the row or the badge) |
| `show_best_toggled` | user | `on`, `view`, `show`. Show my best turned on |
| `data_exported` | user | `sunsets` |
| `account_deleted` | user | none |

`has_people` is null until the scorer (v2.1+) has looked at the photo; it normally has by the time a
story is saved or a sunset shared.

## Homepage funnel (Homepage Build Spec 5)

Campaign links look like `https://www.sunsetsoulstories.com/?utm_source=text&utm_campaign=beta-wave-1`.
The homepage keeps the UTM values in a cookie for a day (`ss_utm`), so they go with
`home_signup_tapped` and `signed_up` too. In PostHog: a funnel `home_viewed` →
`home_signup_tapped` → `signed_up` (where `from_home = true`), broken down by `utm_campaign`.
Unique visitors: `home_viewed` counted by unique users.

## The PRD's metrics, as PostHog insights

| PRD metric | Insight |
|---|---|
| New users who save a 2nd entry within 7 days | Funnel: `signed_up` → `entry_saved` → `entry_saved`, conversion window 7 days |
| Entries with a story | `story_saved` with `first_story = true`, unique `entry_id` ÷ `entry_saved` count |
| Entries shared | `entry_shared` unique `entry_id` ÷ `entry_saved` count |
| Shared entries with a reaction | `reaction_received` unique `entry_id` ÷ `entry_shared` unique `entry_id` |
| Share page → "Start your own Journal" | `share_signup_tapped` ÷ `share_page_viewed`; and `signed_up` where `from_share = true` |
| Entries per active user per week | `entry_saved` total ÷ weekly active users |
| **With people vs. without (the main test)** | The share and reaction rates above, broken down by `has_people` |
| Shares that include voice | `entry_shared` with `include_voice = true` ÷ `entry_shared` with `has_voice = true` |
| "Start your own Journal" for people named in a photo vs. other friends | `share_signup_tapped` and `share_page_viewed` broken down by `personal` |
| Photos with people where names are added | `names_added` unique `entry_id` ÷ entries with `has_people = true` (or `story_saved` with `has_people = true` and `names_count > 0`) |
| Use of the With people filter | `journal_filtered` with `show = people`, unique users |
| Rarity levels: Score details opened, before and after | `score_details_opened` per active user per week |
| Rarity levels: share of sunsets at each level, and moments by AI vs. person | `level_revealed` broken down by `level` and `lifted_by_moment`; `special_moment_added` count. (The levels themselves are in the database: `entries.level`, `moment_source`) |
| Rarity levels: "Was this a special moment?" tapped, and words added | `special_moment_link_tapped` ÷ entries; `special_moment_added` ÷ `special_moment_link_tapped` |
| Rarity levels: Once in a Lifetime calls and undos | `once_called`, `once_undone`, per user |

Every entry fact set also carries `names_count`.

Not tracked yet: map posts (Phase 6), opening Sunsets with [Name] (4f-5 adds it with shared sets), friends' memories (4f-4), and the Story
Capture details that happen only in the browser (opening "Need ideas?", playing a recording). Add them
with the feature, from the server where possible.

Your own and Louise's testing shows up as users; filter those accounts out by distinct id (the user id
on `/admin/users`) if they skew the numbers.
