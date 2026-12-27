"use client";

import type { SkyMoment } from "@/lib/sky-moment";
import { useState } from "react";
import { ChoiceCards, ShareMyStory, type StoryChoice } from "@/components/choice-cards";
import { ShareIcon } from "@/components/share-icon";
import { joinNames } from "@/lib/people-input";
import { formatDuration } from "@/lib/story/voice";
import { ShareButton } from "../share-button";

const SOMEONE_ELSE = "";

/**
 * Who the link is for (only when the photo has names) and Share my story (only when the story was
 * spoken; With my voice is chosen to start). Share makes the link, personal or normal, and opens the share menu.
 */
export function BeforeYouShareForm({
  entryId,
  ownerName,
  skyMoment,
  names,
  voiceMs,
  shareUrl,
  hasStory,
}: {
  entryId: string;
  ownerName: string | null;
  /** The preview of the Share Page's greeting says "sunrise" for sunrises (PRD 6.11c). */
  skyMoment: SkyMoment;
  names: string[];
  /** Total length of the recordings; 0 when the story wasn't spoken. */
  voiceMs: number;
  /** The normal link, if the sunset is shared already. */
  shareUrl: string | null;
  /** Whether the Share Page shows a story, for the share message's wording. */
  hasStory: boolean;
}) {
  // The first named person is picked to start (Build Spec 2.7).
  const [recipient, setRecipient] = useState(names[0] ?? SOMEONE_ELSE);
  // With my voice is chosen to start (PRD 6.10f, decided November 28, 2026).
  const [story, setStory] = useState<StoryChoice>("voice");
  const owner = ownerName ?? "Someone";

  return (
    <div className="flex flex-col gap-6">
      {names.length > 0 && (
        <ChoiceCards
          name="recipient"
          heading="Who are you sending this to?"
          description={
            names.length === 1
              ? `${names[0]} is in this photo. Pick ${names[0]} and the link will greet ${names[0]} by name.`
              : `${joinNames(names)} are in this photo. Pick who you're sending it to and the link will greet them by name.`
          }
          choices={[...names, SOMEONE_ELSE].map((name) => ({
            value: name,
            label: name || "Someone else",
            detail: <>&ldquo;{name ? `${name}, you're in ${owner}'s ${skyMoment}` : `${owner} shared a ${skyMoment} with you`}&rdquo;</>,
          }))}
          value={recipient}
          onChange={setRecipient}
        />
      )}

      {voiceMs > 0 && (
        <ShareMyStory
          name="story"
          voiceDetail={`Your voice (${formatDuration(voiceMs)}) and the written story`}
          value={story}
          onChange={setStory}
        />
      )}

      <ShareButton
        entryId={entryId}
        initialUrl={shareUrl}
        choice={{ recipient: recipient || null, includeVoice: voiceMs > 0 && story === "voice" }}
        icon={<ShareIcon />}
        hasStory={hasStory}
      />
      <p className="text-caption text-ink-muted">
        Next, your phone&apos;s share menu opens. This step only appears when a photo has names or a spoken story.
      </p>
    </div>
  );
}
