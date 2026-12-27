"use client";

import { useRouter } from "next/navigation";
import { useId, useRef } from "react";
import { buttonClass } from "@/components/button";
import { pickPhoto } from "./picked-photo";

export type SendSunsetCardProps = {
  /** /s/[id]/send, with ?r= on a personal link. */
  href: string;
  /** The owner's photo, for the "Louise's" print. */
  photoSrc: string;
  ownerName: string | null;
  /** This friend has sent as many as they can today. */
  limited: boolean;
};

/** An image (a frame with a mountain and the sun), for Choose a sunset photo. */
export function ImageIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.75" />
      <path d="m4 17.5 5-5 4 4 2.5-2.5 4.5 4.5" />
    </svg>
  );
}

// "Send Louise a sunset" (Build Spec 2.1, picture 27): on every Share Page, normal and personal
// links. Before the friend taps Send it sits lower with a secondary button, so Send stays the one
// main button; after Send it comes up under the "Sent!" line with the main button. Choosing a photo
// opens the picker straight away, then the send screen.
export function SendSunsetCard({ href, photoSrc, ownerName, limited, primary }: SendSunsetCardProps & { primary: boolean }) {
  const ids = useId();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const owner = ownerName ?? "them";

  return (
    <section aria-labelledby={`${ids}-heading`} className="flex flex-col items-center gap-4 rounded-ss-lg border-[1.5px] border-reaction-selected-border bg-surface-raised p-5 text-center">
      <div aria-hidden="true" className="flex items-end justify-center gap-1 pt-2">
        <figure className="-rotate-6 rounded-ss-sm bg-surface p-1.5 pb-1 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small decorative print of the shared photo. */}
          <img src={photoSrc} alt="" className="size-20 rounded-[2px] object-cover" />
          <figcaption className="pt-1 text-caption text-ink-muted">{ownerName ? `${ownerName}'s` : "Theirs"}</figcaption>
        </figure>
        <figure className="rotate-6 rounded-ss-sm bg-surface p-1.5 pb-1 shadow-sm">
          <div className="flex size-20 items-center justify-center rounded-[2px] border-[1.5px] border-dashed border-border-subtle text-title-2 text-ink-muted">+</div>
          <figcaption className="pt-1 text-caption text-ink-muted">Your sunset</figcaption>
        </figure>
      </div>
      <div className="flex flex-col gap-1">
        <h2 id={`${ids}-heading`} className="font-serif text-title-3">
          Send {owner} a sunset
        </h2>
        <p className="text-body text-ink-muted">With the story behind it.</p>
      </div>
      {limited ? (
        <p role="status" className="text-label font-bold">
          You can send more tomorrow.
        </p>
      ) : (
        <>
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              pickPhoto(file);
              router.push(href);
            }}
          />
          <button type="button" onClick={() => input.current?.click()} className={buttonClass(primary ? "action" : "secondary", "w-full gap-2")}>
            <ImageIcon />
            Choose a sunset photo
          </button>
        </>
      )}
      <p className="text-caption text-ink-muted">No account needed. Only {owner} will see it.</p>
    </section>
  );
}
