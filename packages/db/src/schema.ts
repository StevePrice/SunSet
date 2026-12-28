// Drizzle table definitions. `entries` is the Journal; Better Auth owns users, sessions, accounts, verifications and
// rate_limits (field names follow its core schema; table names are plural via `usePlural`).
import { sql } from "drizzle-orm";
import { type AnyPgColumn, bigint, boolean, index, integer, jsonb, numeric, pgTable, primaryKey, smallint, text, timestamp, unique, uniqueIndex } from "drizzle-orm/pg-core";
import { point4326 } from "./point";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // "admin" can see every Journal (logged in admin_log), manage accounts and use the calibration tools.
  role: text("role").notNull().default("user"),
  // Set when an admin disables the account: it can't sign in by any method until re-enabled.
  disabledAt: timestamp("disabled_at", { withTimezone: true }),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  // Settings (Phase 5). AI story help on or off, and when the first-use AI notice was seen.
  aiStoryHelp: boolean("ai_story_help").notNull().default(true),
  aiNoticeSeenAt: timestamp("ai_notice_seen_at", { withTimezone: true }),
  // The one-time "Know someone who'd love this?" card on From your friends (PRD 6.12d): when it was
  // first shown, and when it was dismissed or used. Once closed it never comes back.
  inviteCardShownAt: timestamp("invite_card_shown_at", { withTimezone: true }),
  inviteCardClosedAt: timestamp("invite_card_closed_at", { withTimezone: true }),
  // Rarity levels: the sunset whose reveal said "Your first Special sunset" (shown once, ever), and
  // when the quiet "How levels work" link was tapped (it then stops showing).
  firstLevelEntryId: text("first_level_entry_id"),
  howLevelsTappedAt: timestamp("how_levels_tapped_at", { withTimezone: true }),
  // "Want an email when someone responds?" (MVP PRD 6.9b, decided December 26, 2026): asked once,
  // after the first share; no until they say yes. Separate from the two friend emails (Phase 4g).
  // One email a day at most: when the last one went, and the time it covered responses up to.
  responseEmails: boolean("response_emails").notNull().default(false),
  responseEmailAskedAt: timestamp("response_email_asked_at", { withTimezone: true }),
  responseEmailSentAt: timestamp("response_email_sent_at", { withTimezone: true }),
  responseEmailsThrough: timestamp("response_emails_through", { withTimezone: true }),
  // The friend emails (Phase 4g, Build Spec 1.5): "Steve started his Journal with your sunsets" and
  // "Steve sent you a sunset". On to start; each email has a Turn off these emails link.
  friendEmails: boolean("friend_emails").notNull().default(true),
  ...timestamps,
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

// Email verification, password reset and magic-link tokens.
export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

// Shared across Worker isolates, unlike Better Auth's default in-memory limiter.
export const rateLimits = pgTable("rate_limits", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// A saved sunset. Private to its owner; photos live in R2 under entries/{userId}/{id}/.
export const entries = pgTable(
  "entries",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    story: text("story"),
    // Suggested by AI Story Capture and editable; the caption is what share cards show.
    title: text("title"),
    caption: text("caption"),
    // When the photo was taken (from the photo's metadata), or when it was saved.
    takenAt: timestamp("taken_at", { withTimezone: true }).notNull().defaultNow(),
    // Exact point, never shown publicly; the Live Map (Phase 6) uses a rounded copy.
    location: point4326("location"),
    // The place in words, e.g. "Carlsbad, California": typed by the owner, or the nearest town
    // from `places` (GeoNames). Shown in the Journal and offered for share links.
    placeName: text("place_name"),
    // The IANA time zone the date is shown in everywhere (Phase 4e, one date rule): the time zone
    // of the place, or of the owner's phone when saved. Null for old entries without either.
    timeZone: text("time_zone"),
    // The scorer's people check (Phase 4f, PRD 6.10a): whether anyone is in the photo and roughly
    // how many. Never who. Hidden from the user; null until scored by scorer v2.1 or later.
    hasPeople: boolean("has_people"),
    peopleCount: smallint("people_count"),
    // Sunrise or Sunset (MVP PRD 6.11a), worked out from the photo's time and place, never from the
    // picture. Source: "time" (worked out), "person" (they chose it, and it's never changed back) or
    // "default" (no time on the photo). The source shows how often the automatic rule is right.
    skyMoment: text("sky_moment").notNull().default("sunset"),
    skyMomentSource: text("sky_moment_source").notNull().default("default"),
    // Rarity levels (Rarity Levels PRD 8). The scorer sets the sky level once, from the four scores'
    // average, and it never changes. The moment check (when the owner saves their story or names)
    // or the owner ("Was this a special moment?") can add a moment: one level up. The owner can call
    // it Once in a Lifetime (level_source "person"). `level` is worked out from these (levels.ts in
    // @sunset/db) and is null until the photo is scored. Levels: 0 Everyday … 3 Once in a Lifetime.
    photoClues: text("photo_clues"),
    skyAverage: numeric("sky_average", { precision: 4, scale: 2, mode: "number" }),
    skyLevel: smallint("sky_level"),
    moment: boolean("moment").notNull().default(false),
    // About 15 words, for the Moment line; the label is a few words for the reveal ("Extraordinary
    // sky + your 40th anniversary").
    momentReason: text("moment_reason"),
    momentLabel: text("moment_label"),
    // "ai" or "person".
    momentSource: text("moment_source"),
    momentCheckedAt: timestamp("moment_checked_at", { withTimezone: true }),
    level: smallint("level"),
    // "worked_out" or "person" (called Once in a Lifetime).
    levelSource: text("level_source").notNull().default("worked_out"),
    onceCalledAt: timestamp("once_called_at", { withTimezone: true }),
    // The level the owner has last seen revealed, so each level change plays its reveal once.
    levelSeen: smallint("level_seen"),
    photoWidth: integer("photo_width").notNull(),
    photoHeight: integer("photo_height").notNull(),
    // A copy (Phase 4g, Claim your sunsets): a sunset someone shared with this person, copied into
    // their Journal when they joined. It's theirs to keep: the original can be deleted and the copy
    // stays. Copied: the photo, title, date, town, Sunrise or Sunset, the sharer's story (read-only)
    // and what this person added to the story. Never the exact location, names, other friends'
    // replies or the score; copies are never scored or sent to AI. `copied_at` marks a copy.
    copiedAt: timestamp("copied_at", { withTimezone: true }),
    copiedFromEntryId: text("copied_from_entry_id").references((): AnyPgColumn => entries.id, { onDelete: "set null" }),
    sharedByUserId: text("shared_by_user_id").references(() => users.id, { onDelete: "set null" }),
    sharedByName: text("shared_by_name"),
    sharedStory: text("shared_story"),
    // "What you added": the words this person sent with Add to the story (4f-4).
    addedStory: text("added_story"),
    // Knowing when someone responds (MVP PRD 6.9b): reactions, notes and additions after
    // `responses_seen_at` are new (the "New reaction" tag and the dot on the Journal tab) until the
    // owner opens the sunset; the Journal card also goes when closed with ×.
    responsesSeenAt: timestamp("responses_seen_at", { withTimezone: true }),
    responseCardClosedAt: timestamp("response_card_closed_at", { withTimezone: true }),
    // Explore (MVP PRD 6.14): the child check, run by AI the first time the owner taps Post.
    // "none", or "possible" (it may show a child: held back). "cleared" when Louise or Steve look
    // again and find no child. Never sent anywhere else; null until checked.
    childCheck: text("child_check"),
    childCheckedAt: timestamp("child_checked_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("entries_user_taken_at_idx").on(table.userId, table.takenAt.desc()),
    // One copy of a sunset per person, however many links bring it.
    uniqueIndex("entries_user_copied_from_idx")
      .on(table.userId, table.copiedFromEntryId)
      .where(sql`${table.copiedFromEntryId} is not null`),
  ],
);

// The recordings that come with a copy (Phase 4g): the sharer telling the story ("owner", only
// when their voice was included on the link) and this person's own Add to the story recording
// ("added"). Copied files, private in R2 at entries/{userId}/{entryId}/copied/{id}.{ext}, so the
// sharer deleting theirs never removes these.
export const copiedClips = pgTable(
  "copied_clips",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    r2Key: text("r2_key").notNull(),
    contentType: text("content_type").notNull(),
    durationMs: integer("duration_ms").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("copied_clips_entry_idx").on(table.entryId, table.role, table.position)],
);

// Towns and cities from GeoNames (cities with 1,000+ people, CC BY 4.0), for turning a photo's
// location into words ("Carlsbad, California") without sending it to anyone. Loaded by
// scripts/load-places.mjs, not by migrations: the data is large and comes from geonames.org.
export const places = pgTable(
  "places",
  {
    // The GeoNames id.
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    // State, province or region (GeoNames admin1), e.g. "California".
    region: text("region"),
    countryCode: text("country_code").notNull(),
    country: text("country"),
    population: integer("population").notNull().default(0),
    timeZone: text("time_zone"),
    location: point4326("location").notNull(),
  },
  (table) => [index("places_location_idx").using("gist", table.location)],
);

// An entry's score, one row per scorer version so re-scoring keeps history. Written by the
// scoring Worker; `details` holds the pixel metrics and what the vision model saw.
export const entryScores = pgTable(
  "entry_scores",
  {
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    scorerVersion: text("scorer_version").notNull(),
    // pending | done | not_sunset | failed
    status: text("status").notNull().default("pending"),
    palette: smallint("palette"),
    reach: smallint("reach"),
    setting: smallint("setting"),
    wow: smallint("wow"),
    composite: numeric("composite", { precision: 4, scale: 2, mode: "number" }),
    displayScore: smallint("display_score"),
    details: jsonb("details").$type<Record<string, unknown>>(),
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    scoredAt: timestamp("scored_at", { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.entryId, table.scorerVersion] })],
);

// A public share link for an entry, at /s/{id}. At most one per entry; "Stop sharing" deletes
// the row, so the old link stops working for good. The id is random and unguessable.
export const shares = pgTable(
  "shares",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .unique()
      .references(() => entries.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Optional place name the owner typed for this share; the entry's exact location is never shared.
    place: text("place"),
    // The owner's time zone when they shared, so the date shown is the day they saw the sunset.
    timeZone: text("time_zone").notNull(),
    // Include my voice (Phase 4f-3) for the normal link: friends can hear the owner tell the story.
    // Off unless the owner turns it on. Personal links have their own switch (share_recipients).
    includeVoice: boolean("include_voice").notNull().default(false),
    ...timestamps,
  },
  (table) => [index("shares_user_idx").on(table.userId)],
);

// A personal link (Phase 4f-3, Build Spec 2.7–2.8): the share sent to someone named in the photo.
// /s/[share id]?r=[token] greets them by name ("Steve, you're in Louise's sunset"), skips the
// first-name question and offers "I was there!". One per name per share; Stop sharing (deleting the
// share) ends every personal link with it.
export const shareRecipients = pgTable(
  "share_recipients",
  {
    id: text("id").primaryKey(),
    shareId: text("share_id")
      .notNull()
      .references(() => shares.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // 22 random base62 characters; the link works only with it.
    token: text("token").notNull().unique(),
    includeVoice: boolean("include_voice").notNull().default(false),
    // The reaction visitor made the first time they reacted, so "I was there!" can be shown as theirs.
    visitorId: text("visitor_id").references(() => reactionVisitors.id, { onDelete: "set null" }),
    // Claim your sunsets (Phase 4g): the account this sunset was copied to. Claimed once.
    claimedUserId: text("claimed_user_id").references(() => users.id, { onDelete: "set null" }),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("share_recipients_share_name_idx").on(table.shareId, sql`lower(${table.name})`)],
);

// A friend who reacted to a shared sunset (Phase 4b). No account: the id lives in a long-lived
// cookie on their device, and the first name they typed is kept with it. The name is given at Send
// (PRD 6.9a, December 5, 2026), so a friend who records before then is a visitor without a name
// until they send; only their unsent recording is kept for them, and the owner sees nothing of it.
export const reactionVisitors = pgTable("reaction_visitors", {
  id: text("id").primaryKey(),
  name: text("name"),
  ...timestamps,
});

// One reaction (wow | wish | love) from one visitor on one share link. Owner-only reads go through
// the entry (Afterglow); public reads go through the share. "Stop sharing" deletes the share and
// sets share_id to null here, so the reactions can no longer be reached from any public link but
// the owner keeps them in Afterglow.
export const reactions = pgTable(
  "reactions",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    shareId: text("share_id").references(() => shares.id, { onDelete: "set null" }),
    visitorId: text("visitor_id")
      .notNull()
      .references(() => reactionVisitors.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("reactions_share_visitor_kind_unique").on(table.shareId, table.visitorId, table.kind),
    index("reactions_entry_idx").on(table.entryId),
  ],
);

// The optional short note a visitor leaves with their reactions: one per visitor per share.
export const reactionNotes = pgTable(
  "reaction_notes",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    shareId: text("share_id").references(() => shares.id, { onDelete: "set null" }),
    visitorId: text("visitor_id")
      .notNull()
      .references(() => reactionVisitors.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    ...timestamps,
  },
  (table) => [
    unique("reaction_notes_share_visitor_unique").on(table.shareId, table.visitorId),
    index("reaction_notes_entry_idx").on(table.entryId),
  ],
);

// One AI Story Capture interview per entry (Phase 5). `turns` holds each question and answer in
// order; `drafts` holds each written version, keyed by style, with the number of turns it was
// written from so stale drafts can be spotted. A spoken answer lists its recordings (story_clips).
export type StoryTurn = { question: string | null; answer: string; via: "typed" | "spoken"; clipIds?: string[] };
export type StoryDraft = { text: string; turns: number; edited: boolean };
// "What you said": the cleaned-up transcript, with the number of turns it was made from.
export type StorySaid = { text: string; turns: number };

export const storySessions = pgTable("story_sessions", {
  entryId: text("entry_id")
    .primaryKey()
    .references(() => entries.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  openers: jsonb("openers").$type<string[]>().notNull().default([]),
  // Every question shown so far, so "Ask me something else" never repeats one.
  asked: jsonb("asked").$type<string[]>().notNull().default([]),
  turns: jsonb("turns").$type<StoryTurn[]>().notNull().default([]),
  nextQuestion: text("next_question"),
  // The interviewer's read of the last answer: wrap up, go gently, or show support resources.
  wrapUp: boolean("wrap_up").notNull().default(false),
  sensitive: boolean("sensitive").notNull().default(false),
  safetyConcern: boolean("safety_concern").notNull().default(false),
  drafts: jsonb("drafts").$type<Record<string, StoryDraft>>().notNull().default({}),
  title: text("title"),
  caption: text("caption"),
  said: jsonb("said").$type<StorySaid>(),
  ...timestamps,
});

// One voice recording: a clip per spoken answer, private in R2 at
// entries/{userId}/{entryId}/clips/{id}.{ext}. The transcript is kept even if the user edits
// their answer, and stays null when transcription failed so it can be retried.
export const storyClips = pgTable(
  "story_clips",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    r2Key: text("r2_key").notNull(),
    contentType: text("content_type").notNull(),
    durationMs: integer("duration_ms").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    transcript: text("transcript"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("story_clips_entry_idx").on(table.entryId, table.createdAt), index("story_clips_user_idx").on(table.userId)],
);

// Who's in a sunset (Phase 4f, Sunsets Together): names the owner typed or tapped. Owner-only,
// never shown to friends unless shared later (4f-3). No face recognition: the scorer only says
// whether people are in the photo; the owner says who. A name appears once per entry, ignoring case.
export const entryPeople = pgTable(
  "entry_people",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("entry_people_entry_name_idx").on(table.entryId, sql`lower(${table.name})`),
    index("entry_people_user_idx").on(table.userId, table.createdAt.desc()),
  ],
);

// Add to the story (Phase 4f-4, PRD 6.10e): what a friend adds on the Share Page, typed or spoken
// (up to 1 minute). One per friend per share link, which they can change. Owner-only. A spoken one
// is stored as soon as it's recorded, so its words can be shown back for editing; until the friend
// taps Send, `sent_at` is null and the owner doesn't see it. The audio lives in R2 under the
// owner's entry (entries/{owner}/{entry}/additions/), so deleting the entry or account removes it.
export const storyAdditions = pgTable(
  "story_additions",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    shareId: text("share_id").references(() => shares.id, { onDelete: "set null" }),
    visitorId: text("visitor_id")
      .notNull()
      .references(() => reactionVisitors.id, { onDelete: "cascade" }),
    // What they typed, or the words from their recording as they left them.
    body: text("body"),
    r2Key: text("r2_key"),
    contentType: text("content_type"),
    durationMs: integer("duration_ms"),
    sizeBytes: integer("size_bytes"),
    // What speech-to-text heard, before the friend changed anything.
    transcript: text("transcript"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    unique("story_additions_share_visitor_unique").on(table.shareId, table.visitorId),
    index("story_additions_entry_idx").on(table.entryId, table.sentAt),
  ],
);

// A shared set (Phase 4f-5, Build Spec 2.3–2.5): "Send Steve all your sunsets together", one link
// at /s/set/{id} with the sunsets the owner left checked. Always for one named person, so the page
// greets them ("Steve, Louise shared 11 sunsets with you") and offers "I was there!". At most one
// live set per person: sharing again changes the same link. Stop sharing sets `stopped_at`, so the
// link stops working for good while the owner keeps the replies.
export const shareSets = pgTable(
  "share_sets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    personName: text("person_name").notNull(),
    includeVoice: boolean("include_voice").notNull().default(false),
    // The owner's time zone when they shared, for sunsets that have none of their own.
    timeZone: text("time_zone").notNull(),
    // The reaction visitor the named person became the first time they replied (shown as theirs).
    visitorId: text("visitor_id").references(() => reactionVisitors.id, { onDelete: "set null" }),
    // Claim your sunsets (Phase 4g): the account the set's sunsets were copied to.
    claimedUserId: text("claimed_user_id").references(() => users.id, { onDelete: "set null" }),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    stoppedAt: timestamp("stopped_at", { withTimezone: true }),
    // Replies to the set are new until the owner opens Sunsets with [Name] (as for entries).
    repliesSeenAt: timestamp("replies_seen_at", { withTimezone: true }),
    replyCardClosedAt: timestamp("reply_card_closed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("share_sets_user_idx").on(table.userId),
    uniqueIndex("share_sets_live_person_idx")
      .on(table.userId, sql`lower(${table.personName})`)
      .where(sql`${table.stoppedAt} is null`),
  ],
);

// The sunsets in a set, in the order shown (newest first when shared). Deleting a sunset takes it
// out of every set.
export const shareSetEntries = pgTable(
  "share_set_entries",
  {
    setId: text("set_id")
      .notNull()
      .references(() => shareSets.id, { onDelete: "cascade" }),
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.setId, table.entryId] }), index("share_set_entries_entry_idx").on(table.entryId)],
);

// One reply for the whole set (Build Spec 2.5): reactions and a note attach to the set, not to
// each sunset. Same kinds and limits as single-sunset reactions.
export const setReactions = pgTable(
  "set_reactions",
  {
    id: text("id").primaryKey(),
    setId: text("set_id")
      .notNull()
      .references(() => shareSets.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id")
      .notNull()
      .references(() => reactionVisitors.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("set_reactions_set_visitor_kind_unique").on(table.setId, table.visitorId, table.kind)],
);

export const setNotes = pgTable(
  "set_notes",
  {
    id: text("id").primaryKey(),
    setId: text("set_id")
      .notNull()
      .references(() => shareSets.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id")
      .notNull()
      .references(() => reactionVisitors.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    ...timestamps,
  },
  (table) => [unique("set_notes_set_visitor_unique").on(table.setId, table.visitorId)],
);

// One row per AI call, for the per-user daily limit.
export const aiCalls = pgTable(
  "ai_calls",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ai_calls_user_created_idx").on(table.userId, table.createdAt)],
);

// The activity log: every admin action, and every time an admin opens someone else's Journal or
// entry. No foreign keys, and the emails are copied in, so a row still reads correctly after the
// admin or the target account has been deleted. `adminId` is null when the system acted (an
// account promoted by ADMIN_EMAILS). Actions: view_journal, view_entry, set_role, disable, enable,
// sign_out_everywhere, delete_account, rescore_all.
export const adminLog = pgTable(
  "admin_log",
  {
    id: text("id").primaryKey(),
    adminId: text("admin_id"),
    adminEmail: text("admin_email"),
    action: text("action").notNull(),
    targetUserId: text("target_user_id"),
    targetEmail: text("target_email"),
    entryId: text("entry_id"),
    details: jsonb("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("admin_log_target_idx").on(table.targetUserId, table.createdAt),
    index("admin_log_created_idx").on(table.createdAt),
  ],
);

// The reference photo set the founders rate to calibrate the scorer (concept doc, "Keeping Scores
// Consistent"). Photos live in R2 at calibration/{id}.jpg; `model` holds the current scorer's result.
export type CalibrationModelScore = {
  scorerVersion: string;
  isSunset: boolean;
  palette?: number;
  reach?: number;
  setting?: number;
  wow?: number;
  wowReason?: string;
};

export const calibrationPhotos = pgTable("calibration_photos", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  credit: text("credit"),
  sourceUrl: text("source_url"),
  isSunset: boolean("is_sunset").notNull().default(true),
  model: jsonb("model").$type<CalibrationModelScore>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// One side-by-side judgement: which of two photos has more of a parameter.
export const calibrationVotes = pgTable(
  "calibration_votes",
  {
    id: text("id").primaryKey(),
    raterId: text("rater_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    param: text("param").notNull(),
    leftId: text("left_id")
      .notNull()
      .references(() => calibrationPhotos.id, { onDelete: "cascade" }),
    rightId: text("right_id")
      .notNull()
      .references(() => calibrationPhotos.id, { onDelete: "cascade" }),
    // left | right | same
    choice: text("choice").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("calibration_votes_param_idx").on(table.param, table.raterId)],
);

// Explore (MVP PRD 6.14, plan in sunset-soul-plan-explore.md): a sunset its owner chose to post for
// everyone signed in to Sunset Soul. One per sunset. A post shows the photo, title, date, the
// owner's first name and the town, and the story only when `with_story`; the title and story are
// read from the sunset, so an edit shows at once. Removing it deletes the row; deleting the sunset
// or the account takes it too.
// - status "live": on Explore. "held": it didn't pass a check (`hold_reason`: child, not_sunset,
//   unsafe or unchecked); only the owner sees it, and they can ask Louise and Steve to look again
//   (`look_again_at`). "hidden": Louise or Steve took it off Explore.
export const explorePosts = pgTable(
  "explore_posts",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id")
      .notNull()
      .unique()
      .references(() => entries.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    withStory: boolean("with_story").notNull(),
    status: text("status").notNull(),
    holdReason: text("hold_reason"),
    // The owner checked "There are no children in this photo" (K11), when the AI saw people.
    peopleConfirmedAt: timestamp("people_confirmed_at", { withTimezone: true }),
    lookAgainAt: timestamp("look_again_at", { withTimezone: true }),
    // When it went live: Explore's order, newest first.
    postedAt: timestamp("posted_at", { withTimezone: true }),
    // Knowing when someone responds (6.9b): Explore reactions after this are new, until the owner
    // opens the sunset; the Journal card also goes when closed with ×.
    reactionsSeenAt: timestamp("reactions_seen_at", { withTimezone: true }),
    reactionCardClosedAt: timestamp("reaction_card_closed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index("explore_posts_live_idx").on(table.postedAt.desc()).where(sql`${table.status} = 'live'`)],
);

// A reaction on Explore, from someone signed in: the same four kinds as the Share Page. Everyone
// sees how many, never who, including the person who posted (6.14).
export const exploreReactions = pgTable(
  "explore_reactions",
  {
    postId: text("post_id")
      .notNull()
      .references(() => explorePosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.postId, table.userId, table.kind] })],
);

// Report this sunset (MVP PRD 6.14, K13 to K15): one per person per post. A reported post is
// hidden from the person who reported it at once; Louise and Steve look within a day and keep it
// (resolution "kept") or hide it ("hidden"). The owner is never told who reported it.
export const exploreReports = pgTable(
  "explore_reports",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => explorePosts.id, { onDelete: "cascade" }),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // child | unkind | not_sunset | not_theirs | other
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolution: text("resolution"),
  },
  (table) => [uniqueIndex("explore_reports_post_reporter_idx").on(table.postId, table.reporterId)],
);

// Block (K13): neither person sees the other's sunsets on Explore. The blocked person isn't told.
export const exploreBlocks = pgTable(
  "explore_blocks",
  {
    blockerId: text("blocker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.blockerId, table.blockedId] }), index("explore_blocks_blocked_idx").on(table.blockedId)],
);

// Notices for the owner from Friends Become Users (Phase 4g, Build Spec 1.3 and 2.8): "Steve
// started his Journal with 8 of your sunsets together." One per claim. The card shows at the top
// of the Journal until dismissed with × or "Not Steve?" (which also tells the team).
// `person_name` is the name Louise used on the links (for Sunsets with Steve); `friend_name` is
// the first name on Steve's new account.
export const friendNotices = pgTable(
  "friend_notices",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // friend_joined (Send Louise a sunset adds sent_back)
    kind: text("kind").notNull(),
    friendUserId: text("friend_user_id").references(() => users.id, { onDelete: "set null" }),
    friendName: text("friend_name").notNull(),
    personName: text("person_name").notNull(),
    count: integer("count").notNull(),
    // One of the owner's sunsets the friend saved, for the card's photo.
    photoEntryId: text("photo_entry_id").references(() => entries.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
    notThemAt: timestamp("not_them_at", { withTimezone: true }),
  },
  (table) => [index("friend_notices_user_idx").on(table.userId, table.createdAt.desc())],
);

// A sunset sent back (Phase 4g, Build Spec 1.4): a friend with a share link replies with a sunset of
// their own, and its story. No account needed. The photo is stored only after the server has
// re-encoded it without its metadata, so no location is ever kept; only the time it was taken and
// the friend's time zone, for the Sunrise or Sunset label if they save it. Seen only by the owner.
//
// A row with no `sent_at` holds a recording the friend made before tapping Send (one per share and
// visitor, like story_additions); the owner never sees it. The row stays when the owner deletes the
// sunset it replied to (it lives in Sent to you), and when the link is stopped.
export const sentBacks = pgTable(
  "sent_backs",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    shareId: text("share_id").references(() => shares.id, { onDelete: "set null" }),
    entryId: text("entry_id").references(() => entries.id, { onDelete: "set null" }),
    visitorId: text("visitor_id")
      .notNull()
      .references(() => reactionVisitors.id, { onDelete: "cascade" }),
    // The friend's first name when they sent it.
    name: text("name"),
    photoR2Key: text("photo_r2_key"),
    photoWidth: integer("photo_width"),
    photoHeight: integer("photo_height"),
    storyText: text("story_text"),
    clipR2Key: text("clip_r2_key"),
    clipContentType: text("clip_content_type"),
    clipDurationMs: integer("clip_duration_ms"),
    clipSizeBytes: integer("clip_size_bytes"),
    // What speech-to-text heard, before the friend changed anything.
    transcript: text("transcript"),
    takenAt: timestamp("taken_at", { withTimezone: true }),
    timeZone: text("time_zone"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    // The friend saved it to their own Journal (Keeping it).
    savedEntryId: text("saved_entry_id").references(() => entries.id, { onDelete: "set null" }),
    // The owner deleted it.
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    // Receiving it (Build Spec 2.8–2.11): the owner opened it, closed its Journal card with ×, and
    // was emailed about it.
    seenAt: timestamp("seen_at", { withTimezone: true }),
    noticeClosedAt: timestamp("notice_closed_at", { withTimezone: true }),
    emailedAt: timestamp("emailed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("sent_backs_owner_idx").on(table.ownerUserId, table.sentAt.desc()),
    index("sent_backs_visitor_idx").on(table.visitorId, table.sentAt),
    uniqueIndex("sent_backs_draft_unique")
      .on(table.shareId, table.visitorId)
      .where(sql`${table.sentAt} is null`),
  ],
);

// The owner's reactions to a sunset sent back (Build Spec 1.4, 2.9): "Let Steve know you loved it",
// the four Share Page kinds. Seen by the owner and, once they have a Journal, the sender.
export const sentBackReactions = pgTable(
  "sent_back_reactions",
  {
    sentBackId: text("sent_back_id")
      .notNull()
      .references(() => sentBacks.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sentBackId, table.kind] })],
);
