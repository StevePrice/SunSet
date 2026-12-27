import type { HoldReason } from "@/lib/explore";

// The words on "This one can't be posted" (MVP PRD 6.14, K12): why, and the link to ask Louise and
// Steve to look again. Kept apart so the client can import it and the tests can check it.
export const HOLD_TEXT: Record<HoldReason, { why: string; lookAgain: string }> = {
  child: {
    why: "It looks like there may be a child in this photo. To keep children safe, we don't show their photos on Explore.",
    lookAgain: "No children in it? Ask us to look again",
  },
  not_sunset: {
    why: "It doesn't look like a sunset or sunrise to us, and Explore is only for those.",
    lookAgain: "It is one? Ask us to look again",
  },
  unsafe: {
    why: "It may show something that isn't right for everyone on Sunset Soul to see.",
    lookAgain: "Think we got it wrong? Ask us to look again",
  },
  unchecked: {
    why: "We couldn't finish checking this photo, so it can't go on Explore yet.",
    lookAgain: "Ask us to look again",
  },
};

export const STILL_YOURS = "It's still in your Journal, and you can still share it with family and friends.";
export const LOOK_AGAIN_ASKED = "Thanks. We'll take a look within a day.";
export const STILL_CHECKING = "We're still checking this photo. Try again in a minute.";
export const CHECK_FAILED = "We couldn't check this photo just now. Try again in a minute.";
