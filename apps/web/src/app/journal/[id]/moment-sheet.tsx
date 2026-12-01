"use client";

// "What made it special?" (Rarity Levels PRD steps 3 and 4; H4, H5): a few words, typed or spoken,
// added to the end of the story; the moment moves the sunset up one level. The checkbox calls it
// Once in a Lifetime, with a gentle yearly count. Not just a yes button, on purpose.
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { buttonClass } from "@/components/button";
import { SheetHeader } from "@/components/level-sheets";
import { BottomSheet } from "@/components/bottom-sheet";
import { fieldClass, noticeClass } from "@/components/styles";
import { addMomentAction, levelEventAction } from "./level-actions";
import { retryTranscriptionAction, tidyAction } from "./story/actions";
import { MicIcon, MicNote, RecordingScreen, useVoiceRecorder, VoiceStatus } from "./story/voice-recorder";

const MIC_NOTE_KEY = "ss-mic-note-seen";

function micNoteSeen(): boolean {
  try {
    return localStorage.getItem(MIC_NOTE_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberMicNote() {
  try {
    localStorage.setItem(MIC_NOTE_KEY, "1");
  } catch {
    // Private browsing: the note shows again next time, which is harmless.
  }
}

export function MomentSheet({
  entryId,
  onceLine,
  voice: voiceOn,
  onClose,
}: {
  entryId: string;
  /** "This will be your 2nd Once in a Lifetime this year." */
  onceLine: string;
  /** The microphone, when AI story help is on (speech becomes text through AI). */
  voice: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [words, setWords] = useState("");
  const [once, setOnce] = useState(false);
  const [clipIds, setClipIds] = useState<string[]>([]);
  const [tidying, setTidying] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const voice = useVoiceRecorder({
    uploadUrl: `/api/entries/${entryId}/clips`,
    retryTranscription: (clipId) => retryTranscriptionAction(entryId, clipId),
    onClip: (clip) => setClipIds((list) => [...list, clip.id]),
    onTranscript: (text) => {
      setTidying(true);
      void tidyAction(entryId, text)
        .catch(() => ({ text }))
        .then((tidied) => {
          const said = tidied.text || text;
          setWords((current) => (current.trim() ? `${current.trim()} ${said}` : said));
          setTidying(false);
        });
    },
    onTypeInstead: (why) => setMessage(why ?? null),
  });

  function startVoice() {
    if (micNoteSeen()) void voice.start();
    else setMicNote(true);
  }

  function check(on: boolean) {
    setOnce(on);
    if (on) void levelEventAction(entryId, { event: "once_checked", where: "sheet" });
  }

  function save() {
    setMessage(null);
    startSaving(async () => {
      const result = await addMomentAction(entryId, { words, clipIds, once });
      if ("error" in result) return setMessage(result.error);
      onClose();
      router.refresh();
    });
  }

  return (
    <>
      <BottomSheet labelledBy="moment-title">
        <SheetHeader id="moment-title" title="What made it special?" onClose={onClose} />
        <p className="text-ink-muted">A few words are enough. They&apos;ll be added to your story.</p>
        <label htmlFor="moment-words" className="sr-only">
          What made it special?
        </label>
        <textarea
          id="moment-words"
          value={words}
          onChange={(e) => setWords(e.target.value)}
          rows={4}
          className={`${fieldClass.replace("bg-surface-raised", "bg-surface")} ss-story resize-y p-4`}
        />
        {tidying && (
          <p className="animate-pulse text-caption text-ink-muted" aria-live="polite">
            Turning your words into text…
          </p>
        )}
        <VoiceStatus state={voice.state} onRetry={() => void voice.retry()} onTypeInstead={voice.typeInstead} />
        {voiceOn && (
          <button
            type="button"
            onClick={startVoice}
            disabled={voice.state.kind !== "idle"}
            className={buttonClass("secondary", "w-full justify-start gap-3")}
          >
            <MicIcon size={22} />
            Rather talk than type?
          </button>
        )}
        <hr className="border-divider" />
        <label className="flex min-h-12 cursor-pointer items-center gap-4 text-label font-bold">
          <input type="checkbox" checked={once} onChange={(e) => check(e.target.checked)} className="size-7 shrink-0 accent-action" />
          It was once in a lifetime
        </label>
        {once && <p className="-mt-2 text-caption text-ink-muted">{onceLine}</p>}
        {message && <p className={noticeClass}>{message}</p>}
        <button type="button" onClick={save} disabled={saving || tidying || !words.trim()} className={buttonClass("action", "w-full")}>
          {saving ? "Adding…" : "Add to my story"}
        </button>
        <button type="button" onClick={onClose} className="mx-auto inline-flex min-h-12 items-center text-label underline">
          Not now
        </button>
      </BottomSheet>
      {voice.state.kind === "recording" && (
        <RecordingScreen
          elapsedMs={voice.state.elapsedMs}
          onStop={voice.stop}
          onCancel={voice.cancel}
          header={<h1 className="font-serif text-title-1">What made it special?</h1>}
        />
      )}
      {micNote && (
        <MicNote
          onContinue={() => {
            rememberMicNote();
            setMicNote(false);
            void voice.start();
          }}
          onTypeInstead={() => setMicNote(false)}
        />
      )}
    </>
  );
}
