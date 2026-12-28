-- Beta fix #99: Explore has three reactions (Great shot!, Love this! and Wow!). Sending hugs and
-- Wish I was there come off Explore, so its counts add up. Reactions from family and friends
-- (reactions, set_reactions, sent_back_reactions) are kept as they are.
DELETE FROM "explore_reactions" WHERE "kind" NOT IN ('great', 'love', 'wow');
