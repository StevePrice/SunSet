"use client";

// Add to the story (Phase 4f-4, PRD 6.10e; one reply box decided November 28, 2026, pictures 24
// and 25): the card on the Share Page with one box, "Write back to Louise (optional)", and a
// microphone button inside it to say it instead (up to 1 minute). The recording is uploaded as
// soon as it stops, so its words come back into the box for the friend to read and change; the
// Share Page's one Send button sends it. The state lives in the parent (reactions.tsx).
// On a set page the same box is used without the heading, and without the mic for now.
import { useEffect, useId, useRef, useState } from "react";
import { fieldClass, noticeClass } from "@/components/styles";
import { MAX_ADDITION_LENGTH, MAX_ADDITION_SECONDS } from "@/lib/addition-input";
import { formatDuration, pickRecorderMime } from "@/lib/story/voice";
import { HearYourVoice } from "@/app/journal/[id]/recording";
import { MicIcon, RecordingScreen, useVoiceRecorder, VoiceStatus } from "@/app/journal/[id]/story/voice-recorder";

export type AdditionDraft = {
  mode: "type" | "say";
  text: string;
  /** A recording is stored for this friend (waiting for Send, or sent). */
  clip: { durationMs: number; url: string | null } | null;
  /** The words came back from speech-to-text and haven't been sent yet. */
  heard: boolean;
};

export function AddToStory({
  shareId,
  ownerName,
  heading = true,
  allowVoice = true,
  draft,
  onChange,
  ensureName,
  recordFields,
  disabled,
}: {
  shareId: string;
  ownerName: string;
  /** "Add to the story" above the box (not on a set page, picture 21). */
  heading?: boolean;
  /** The mic button (a single sunset only, for now). */
  allowVoice?: boolean;
  draft: AdditionDraft;
  /** Takes an update, since the recorder's callbacks run long after the render that started them. */
  onChange: (update: (draft: AdditionDraft) => AdditionDraft) => void;
  /** Runs `then` once the friend has given a first name (asks for it if needed). */
  ensureName: (then: () => void) => void;
  /** The first name or personal link, sent with a recording so the server knows who it's from. */
  recordFields: () => Record<string, string>;
  disabled: boolean;
}) {
  const ids = useId();
  // Some in-app browsers (Facebook, Instagram, messaging apps) and older phones can't record.
  // Checked after the first render, so the server and browser draw the same page first.
  const [canRecord, setCanRecord] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  useEffect(() => {
    const supported =
      typeof MediaRecorder !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      pickRecorderMime((t) => MediaRecorder.isTypeSupported(t)) !== null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only check, once.
    setCanRecord(allowVoice && supported);
  }, [allowVoice]);

  // The friend's own recording, played back from the phone (it's never served back to them).
  const playback = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (playback.current) URL.revokeObjectURL(playback.current);
    },
    [],
  );
  const voice = useVoiceRecorder({
    uploadUrl: `/s/${shareId}/additions/clip`,
    fields: recordFields,
    maxSeconds: MAX_ADDITION_SECONDS,
    onRecorded: (blob) => {
      if (playback.current) URL.revokeObjectURL(playback.current);
      playback.current = URL.createObjectURL(blob);
    },
    // Record again replaces the words with the new recording's.
    onClip: ({ durationMs }) => onChange((d) => ({ ...d, mode: "say", clip: { durationMs, url: playback.current }, text: "", heard: false })),
    onTranscript: (text) => onChange((d) => ({ ...d, text, heard: true })),
    onTypeInstead: (message) => {
      if (message) {
        setVoiceNote(message);
        setCanRecord(false);
      }
      onChange((d) => ({ ...d, mode: "type" }));
    },
  });

  const busy = disabled || voice.state.kind === "uploading" || voice.state.kind === "starting";
  const spoken = draft.mode === "say" && draft.clip !== null;

  function record() {
    setVoiceNote(null);
    ensureName(() => void voice.start());
  }

  function removeRecording() {
    onChange((d) => ({ ...d, mode: "type", clip: null, heard: false }));
  }

  return (
    <section
      aria-labelledby={heading ? `${ids}-heading` : undefined}
      aria-label={heading ? undefined : `Write back to ${ownerName}`}
      className="flex flex-col gap-3 rounded-ss-lg bg-surface-raised p-5"
    >
      {heading && (
        <h2 id={`${ids}-heading`} className="font-serif text-title-3">
          Add to the story
        </h2>
      )}

      {spoken && draft.clip && (
        <div className="flex flex-col items-start gap-1">
          {draft.clip.url ? (
            <HearYourVoice
              key={draft.clip.url}
              clips={[draft.clip.url]}
              title="What you said"
              subtitle={`${formatDuration(draft.clip.durationMs)} of 1:00`}
            />
          ) : (
            <p className="text-label font-bold">Your recording · {formatDuration(draft.clip.durationMs)} of 1:00</p>
          )}
          <button type="button" onClick={removeRecording} disabled={busy} className="inline-flex min-h-12 items-center text-label underline">
            Remove recording
          </button>
        </div>
      )}

      <label htmlFor={`${ids}-text`} className={spoken ? "text-caption text-ink-muted" : "sr-only"}>
        {spoken
          ? draft.text || draft.heard
            ? "Here are your words. Change anything you like."
            : "Add your words if you like, so they're easy to read."
          : `Write back to ${ownerName}`}
      </label>
      <div className="relative">
        <textarea
          id={`${ids}-text`}
          value={draft.text}
          onChange={(e) => {
            const text = e.target.value;
            onChange((d) => ({ ...d, text }));
          }}
          maxLength={MAX_ADDITION_LENGTH}
          rows={3}
          disabled={disabled}
          placeholder={spoken ? undefined : `Write back to ${ownerName} (optional)`}
          className={`${fieldClass} ss-story block min-h-28 w-full resize-y ${canRecord ? "pr-20" : ""}`}
        />
        {canRecord && (
          <button
            type="button"
            onClick={record}
            disabled={busy}
            aria-label={spoken ? "Record again" : "Say it instead (up to 1 minute)"}
            className="absolute right-3 bottom-3 flex size-12 items-center justify-center rounded-ss-pill border-[1.5px] border-border-subtle bg-surface text-ink hover:bg-surface-raised disabled:opacity-50"
          >
            <MicIcon size={22} />
          </button>
        )}
      </div>
      <p className="text-caption text-ink-muted">
        Only {ownerName} will {canRecord ? "read or hear" : "read"} it.
      </p>

      {voice.state.kind === "transcribeFailed" ? (
        <p role="status" className={noticeClass}>
          We couldn&apos;t turn that into words, but your recording is saved. You can type what you said, or send it as it is.
        </p>
      ) : (
        <VoiceStatus state={voice.state} canRetry={false} onRetry={() => void voice.retry()} onTypeInstead={voice.typeInstead} />
      )}
      {voiceNote && (
        <p role="status" className={noticeClass}>
          {voiceNote}
        </p>
      )}

      {voice.state.kind === "recording" && (
        <RecordingScreen
          elapsedMs={voice.state.elapsedMs}
          onStop={voice.stop}
          onCancel={voice.cancel}
          limitLabel="1 minute"
          header={<h2 className="font-serif text-title-2">Add to the story</h2>}
        />
      )}
    </section>
  );
}
