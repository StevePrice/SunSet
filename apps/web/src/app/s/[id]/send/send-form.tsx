"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/button";
import { CheckIcon } from "@/components/reaction-icons";
import { fieldClass, noticeClass } from "@/components/styles";
import { preparePhoto, UnsupportedPhotoError, type PreparedPhoto } from "@/lib/photo-processing";
import { MAX_VISITOR_NAME_LENGTH, visitorNameSchema } from "@/lib/reaction-input";
import { MAX_STORY_LENGTH } from "@/lib/entry-input";
import { AddToStory, type AdditionDraft } from "../add-to-story";
import { takePickedPhoto } from "../picked-photo";
import { ImageIcon } from "../send-sunset-card";

const TRY_AGAIN = "Couldn't send. Try again.";
const LIMIT = "You can send more tomorrow.";

/** A closed padlock, for "We remove the photo's exact location before it's sent." */
function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0">
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

type Sent = { id: string; previewUrl: string; story: string | null };

// The send screen (Build Spec 2.2, picture 28) and Sent (2.3, picture 29). The photo comes from the
// Share Page's card (the picker opened there) or is chosen here. The browser re-encodes it (which
// drops its metadata) and the server does it again before anything is stored. The story is typed,
// or said with the same recorder as Add to the story, up to 1 minute. On a failed send the photo
// and story stay on the page.
export function SendForm({
  shareId,
  backHref,
  backLabel,
  ownerName,
  owner,
  knownName,
  recipientToken,
  limited: initiallyLimited,
}: {
  shareId: string;
  backHref: string;
  backLabel: string;
  ownerName: string | null;
  /** The owner's name, or "them". */
  owner: string;
  knownName: string | null;
  recipientToken: string | null;
  limited: boolean;
}) {
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [opening, setOpening] = useState(false);
  const [draft, setDraft] = useState<AdditionDraft>({ mode: "type", text: "", clip: null, heard: false });
  const [nameInput, setNameInput] = useState("");
  const [nameMissing, setNameMissing] = useState(false);
  const [name, setName] = useState(knownName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limited, setLimited] = useState(initiallyLimited);
  const [sent, setSent] = useState<Sent | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const givenName = useRef<string | null>(null);

  const open = useCallback(async (file: File) => {
    setOpening(true);
    setError(null);
    try {
      const prepared = await preparePhoto(file);
      setPhoto((old) => {
        if (old) URL.revokeObjectURL(old.previewUrl);
        return prepared;
      });
    } catch (e) {
      setError(e instanceof UnsupportedPhotoError ? e.message : "Couldn't open that photo. Please try another.");
    } finally {
      setOpening(false);
    }
  }, []);

  // The photo picked on the Share Page's card.
  useEffect(() => {
    const file = takePickedPhoto();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the photo handed over in memory, once.
    if (file) void open(file);
  }, [open]);

  const identity = useCallback(
    (): Record<string, string> => ({
      ...(givenName.current && { name: givenName.current }),
      ...(recipientToken && { recipient: recipientToken }),
    }),
    [recipientToken],
  );

  const needsName = recipientToken === null && !name;
  const spoken = draft.mode === "say" && draft.clip !== null;

  async function send() {
    if (!photo) return;
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.set("photo", photo.photo, "sunset.jpg");
    if (photo.takenAt) body.set("takenAt", photo.takenAt.toISOString());
    body.set("timeZone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    body.set("text", draft.text);
    if (spoken) body.set("spoken", "1");
    for (const [key, value] of Object.entries(identity())) body.set(key, value);
    const response = await fetch(`/s/${shareId}/send/submit`, { method: "POST", body }).catch(() => null);
    setBusy(false);
    if (!response) return setError(TRY_AGAIN);
    const result = (await response.json().catch(() => ({}))) as { error?: string; needName?: boolean; limit?: boolean; id?: string };
    if (response.ok) {
      const story = draft.text.trim() || null;
      setSent({ id: result.id ?? "", previewUrl: photo.previewUrl, story });
      window.scrollTo({ top: 0 });
      return;
    }
    if (result.needName) {
      setName(null);
      setNameMissing(true);
      return requestAnimationFrame(() => nameField.current?.focus());
    }
    if (result.limit) setLimited(true);
    setError(result.error ?? TRY_AGAIN);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!photo) {
      setError("Choose a sunset photo first.");
      return;
    }
    if (needsName) {
      const parsed = visitorNameSchema.safeParse(nameInput);
      if (!parsed.success) {
        setNameMissing(true);
        nameField.current?.focus();
        return;
      }
      givenName.current = parsed.data;
    }
    void send().then(() => {
      if (givenName.current) setName(givenName.current);
    });
  }

  if (sent) {
    return (
      <section aria-labelledby="sent-heading" className="flex flex-col items-center gap-5 text-center">
        <span className="flex size-14 items-center justify-center rounded-ss-pill bg-reaction-selected text-on-reaction">
          <CheckIcon size={30} />
        </span>
        <div className="flex flex-col gap-1">
          <h1 id="sent-heading" className="font-serif text-title-1">
            Sent!
          </h1>
          <p className="text-body">
            {ownerName ?? "They"} will see your sunset{sent.story ? " and its story" : ""}.
          </p>
        </div>
        <div className="flex w-full items-center gap-3 rounded-ss-lg bg-surface-raised p-3 text-left">
          {/* eslint-disable-next-line @next/next/no-img-element -- the friend's own photo, from this phone. */}
          <img src={sent.previewUrl} alt="Your sunset" className="size-16 shrink-0 rounded-ss-sm object-cover" />
          {sent.story && <p className="ss-story line-clamp-2 text-ink-story">{sent.story}</p>}
        </div>
        {/* Keeping it (Build Spec 1.4): a plain link, so it isn't prefetched. */}
        {sent.id && (
          <div className="flex w-full flex-col gap-3 rounded-ss-lg border-[1.5px] border-reaction-selected-border bg-surface-raised p-5">
            <h2 className="font-serif text-title-3">Want to keep this one?</h2>
            <p>Save it to your own Journal, with its story. You&apos;ll also see when {ownerName ?? "they"} react{ownerName ? "s" : ""}.</p>
            <a href={`/s/${shareId}/send/keep?b=${sent.id}`} className={buttonClass("action", "w-full")}>
              Save it to my Journal
            </a>
          </div>
        )}
        <Link href={backHref} className="inline-flex min-h-12 items-center text-label underline">
          {backLabel}
        </Link>
      </section>
    );
  }

  const choose = (
    <input
      ref={picker}
      type="file"
      accept="image/*"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void open(file);
      }}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-title-1">Send {owner} a sunset</h1>
        <p className="text-body text-ink-muted">Share a sunset you&apos;ve seen lately, and the story behind it.</p>
      </div>

      {choose}
      {photo ? (
        <div className="flex flex-col items-start gap-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- a preview from this phone, before upload. */}
          <img
            src={photo.previewUrl}
            alt="Your sunset"
            width={photo.width}
            height={photo.height}
            className="max-h-[60vh] w-full rounded-ss-md bg-surface-raised object-contain"
          />
          <button type="button" onClick={() => picker.current?.click()} disabled={busy || opening} className="inline-flex min-h-12 items-center text-label underline">
            Change photo
          </button>
        </div>
      ) : (
        <Button type="button" onClick={() => picker.current?.click()} disabled={opening || limited} className="w-full gap-2">
          <ImageIcon />
          {opening ? "Opening your photo…" : "Choose a sunset photo"}
        </Button>
      )}

      <AddToStory
        shareId={shareId}
        ownerName={owner}
        draft={draft}
        onChange={setDraft}
        recordFields={identity}
        disabled={busy}
        uploadUrl={`/s/${shareId}/send/clip`}
        title="The story behind it"
        fieldLabel="The story behind it"
        placeholder="Where were you, and what made you stop to look? (optional)"
        footnote={(canRecord) => (canRecord ? "Rather talk? Tap the mic and tell it in up to 1 minute." : `Only ${owner} will read it.`)}
        maxLength={MAX_STORY_LENGTH}
      />

      {needsName && (
        <div className="flex flex-col gap-1">
          <label htmlFor="send-name" className="text-label font-bold">
            Your first name
          </label>
          <p id="send-name-help" className="text-caption text-ink-muted">
            So {ownerName ?? "they"} know{ownerName ? "s" : ""} who it&apos;s from.
          </p>
          <input
            ref={nameField}
            id="send-name"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (nameMissing) setNameMissing(false);
            }}
            maxLength={MAX_VISITOR_NAME_LENGTH}
            autoComplete="given-name"
            aria-describedby={nameMissing ? "send-name-help send-name-note" : "send-name-help"}
            aria-invalid={nameMissing || undefined}
            className={`${fieldClass} mt-1`}
          />
          {nameMissing && (
            <p id="send-name-note" role="status" className={`${noticeClass} mt-1`}>
              Add your first name so {ownerName ?? "they"} know{ownerName ? "s" : ""} it&apos;s from you.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {limited ? (
          <p role="status" className="text-label font-bold">
            {LIMIT}
          </p>
        ) : (
          <Button type="submit" variant="action" disabled={busy || opening || !photo} className="w-full">
            {busy ? "Sending…" : `Send to ${owner}`}
          </Button>
        )}
        <p className="text-caption text-ink-muted">
          {name ? `Sending as ${name}. ` : ""}Only {owner} will see it.
        </p>
        <p className="flex items-start gap-2 text-caption text-ink-muted">
          <LockIcon />
          <span>We remove the photo&apos;s exact location before it&apos;s sent.</span>
        </p>
      </div>

      {error && error !== LIMIT && (
        <p role="alert" className={noticeClass}>
          {error}
        </p>
      )}
    </form>
  );
}
