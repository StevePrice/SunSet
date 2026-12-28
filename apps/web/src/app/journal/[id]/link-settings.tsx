"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { stopSharingAction, stopSharingVoiceAction, updateSharePlaceAction, type ShareLink } from "../actions";
import { joinNames } from "@/lib/people-input";
import { Button } from "@/components/button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { fieldClass, noticeClass, panelClass } from "@/components/styles";
import { MAX_PLACE_LENGTH } from "@/lib/shares";

type PlaceState = { error: string } | { saved: true } | null;

/**
 * Link settings in Afterglow (Phase 4e, Build Spec 3.11): what the link shows, Copy link, the place
 * name friends see, and Stop sharing. Only shown while the sunset is shared.
 */
export function LinkSettings({
  entryId,
  share,
  voice,
}: {
  entryId: string;
  share: ShareLink;
  /** Which links carry the owner's voice (4f-3): the normal link, and personal links by name. */
  voice: { normal: boolean; people: string[] };
}) {
  const router = useRouter();
  const [stoppingVoice, setStoppingVoice] = useState(false);
  const voiceListeners = [...voice.people, ...(voice.normal ? ["anyone with the link"] : [])];
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const [placeState, placeAction, placePending] = useActionState<PlaceState, FormData>(
    async (_prev, form) => (await updateSharePlaceAction(entryId, null, form)) ?? { saved: true },
    null,
  );

  return (
    <section className={panelClass} aria-labelledby="link-settings">
      <h2 id="link-settings" className="font-serif text-title-3">
        Link settings
      </h2>
      <p>Anyone with the link can see the photo, title, story and date, and react. The exact location is never shared, and your voice only if you turned it on.</p>
      <Button
        className="self-start"
        onClick={async () => {
          await navigator.clipboard.writeText(share.url).catch(() => {});
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </Button>
      <form action={placeAction} className="flex flex-col gap-2">
        <label htmlFor="share-place" className="text-label font-bold">
          Place name friends see
        </label>
        <div className="flex gap-2">
          <input
            id="share-place"
            name="place"
            defaultValue={share.place ?? ""}
            maxLength={MAX_PLACE_LENGTH}
            placeholder="e.g. Ocean Beach, San Diego"
            className={`${fieldClass} flex-1`}
          />
          <Button type="submit" disabled={placePending}>
            Save
          </Button>
        </div>
        {placeState && "error" in placeState && (
          <p role="alert" className={noticeClass}>
            {placeState.error}
          </p>
        )}
        {placeState && "saved" in placeState && (
          <p role="status" className="text-caption text-ink-muted">
            Saved.
          </p>
        )}
      </form>
      {voiceListeners.length > 0 && (
        <div className="flex flex-col gap-1">
          <p>Your voice: {joinNames(voiceListeners)} can hear you tell this story.</p>
          <button
            type="button"
            disabled={stoppingVoice}
            onClick={async () => {
              setStoppingVoice(true);
              await stopSharingVoiceAction(entryId);
              setStoppingVoice(false);
              router.refresh();
            }}
            className="inline-flex min-h-12 items-center self-start text-label underline disabled:opacity-50"
          >
            {stoppingVoice ? "Stopping…" : "Stop sharing my voice"}
          </button>
        </div>
      )}
      <button type="button" onClick={() => setAsking(true)} className="inline-flex min-h-12 items-center self-start text-label underline">
        Stop sharing
      </button>
      {asking && (
        <ConfirmSheet
          title="Stop sharing?"
          icon={false}
          confirmLabel="Stop sharing"
          pendingLabel="Stopping…"
          cancelLabel="Keep sharing"
          onConfirm={() => stopSharingAction(entryId)}
          onClose={() => setAsking(false)}
          onDone={() => {
            setAsking(false);
            router.refresh();
          }}
        >
          <p>The link will stop working, for good. You keep your friends&apos; reactions.</p>
        </ConfirmSheet>
      )}
    </section>
  );
}
