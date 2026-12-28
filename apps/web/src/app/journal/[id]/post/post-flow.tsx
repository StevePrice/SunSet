"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { BackButton, BackLink } from "@/components/app-nav";
import { Button, ButtonLink } from "@/components/button";
import { ChoiceCards } from "@/components/choice-cards";
import { PhotoCard } from "@/components/photo-card";
import { noticeClass } from "@/components/styles";
import type { HoldReason } from "@/lib/explore";
import { CHECK_FAILED, HOLD_TEXT, LOOK_AGAIN_ASKED, STILL_CHECKING, STILL_YOURS } from "@/lib/explore-text";
import { lookAgainAction, postAction } from "./actions";

type Preview = {
  firstName: string;
  placeName: string | null;
  title: string | null;
  story: string | null;
  photoWidth: number;
  photoHeight: number;
};

type Held = { reason: HoldReason | "hidden"; asked: boolean };

type Step = { step: "choose" } | { step: "people" } | ({ step: "held" } & Held);

const lock = (
  <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

export function PostFlow({ entryId, preview, held }: { entryId: string; preview: Preview; held: Held | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(held ? { step: "held", ...held } : { step: "choose" });
  // The app asks every time, and nothing is chosen to start (K3).
  const [story, setStory] = useState<"" | "yes" | "no">("");
  const [noChildren, setNoChildren] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startPending] = useTransition();
  const photo = `/api/photos/${entryId}/display`;
  const withStory = preview.story !== null && story === "yes";

  const post = (confirmed: boolean) => {
    setMessage(null);
    startPending(async () => {
      const result = await postAction(entryId, withStory, confirmed).catch(() => null);
      if (!result) setMessage("Couldn't reach Sunset Soul. Check your connection and try again.");
      else if (result.status === "posted") router.push(`/journal/${entryId}`);
      else if (result.status === "confirm_people") setStep({ step: "people" });
      else if (result.status === "held") setStep({ step: "held", reason: result.reason, asked: false });
      else if (result.status === "checking") setMessage(STILL_CHECKING);
      else if (result.status === "try_again") setMessage(CHECK_FAILED);
      else setMessage("This sunset can't be posted.");
    });
  };

  const titleRow = (
    <div className="flex items-center gap-4">
      <PhotoCard src={`/api/photos/${entryId}/thumb`} alt="" square corners="sm" className="w-18 shrink-0" />
      {preview.title && <p className="font-serif text-title-3">{preview.title}</p>}
    </div>
  );
  const notice = message && (
    <p role="status" className={noticeClass}>
      {message}
    </p>
  );

  if (step.step === "held") return <HeldStep entryId={entryId} held={step} titleRow={titleRow} />;

  if (step.step === "people") {
    // K11: only when the AI saw people (or the owner named anyone). The box starts unchecked.
    return (
      <div className="flex flex-col gap-6">
        <BackButton onClick={() => setStep({ step: "choose" })} />
        <h1 className="font-serif text-title-1">There are people in this photo</h1>
        {titleRow}
        <p>Everyone on Sunset Soul will be able to see them, so please make sure they&apos;re okay with it.</p>
        <label
          className={`flex cursor-pointer items-start gap-4 rounded-ss-lg border-[1.5px] bg-surface-raised px-4 py-4 ${noChildren ? "border-ink" : "border-border-subtle"}`}
        >
          <input
            type="checkbox"
            checked={noChildren}
            onChange={(e) => setNoChildren(e.target.checked)}
            className="mt-0.5 size-6 shrink-0 accent-[var(--color-ink)]"
          />
          <span className="flex flex-col gap-1">
            <span className="text-label font-bold">There are no children in this photo</span>
            <span className="text-caption text-ink-muted">To keep children safe, their photos can&apos;t be posted.</span>
          </span>
        </label>
        {notice}
        <div className="flex flex-col gap-3">
          <Button variant="action" className="w-full" disabled={!noChildren || pending} onClick={() => post(true)}>
            {pending ? "Posting…" : "Post"}
          </Button>
          <ButtonLink href={`/journal/${entryId}`} className="w-full">
            Don&apos;t post
          </ButtonLink>
        </div>
        <p className="text-center text-caption text-ink-muted">You can still share it with family and friends.</p>
      </div>
    );
  }

  // K3: Before you post.
  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/journal/${entryId}`} label="Cancel" />
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-title-1">Before you post</h1>
        <p>Everyone on Sunset Soul can see it.</p>
      </div>
      {preview.story && (
        <ChoiceCards<"" | "yes" | "no">
          name="story"
          heading="Include your story?"
          value={story}
          onChange={setStory}
          choices={[
            { value: "yes", label: "Yes, include my story", detail: "People can read the whole story" },
            { value: "no", label: "No, leave it out", detail: "Only the photo and title" },
          ]}
        />
      )}
      <section className="flex flex-col gap-3">
        <h2 className="font-serif text-title-3">How it will look</h2>
        <div className="flex flex-col gap-2 rounded-ss-lg border-[1.5px] border-border-subtle p-4">
          <PhotoCard src={photo} alt={preview.title ?? "Your sunset"} width={preview.photoWidth} height={preview.photoHeight} />
          <span className="mt-1">
            <span className="font-bold">{preview.firstName}</span>
            {preview.placeName && ` · ${preview.placeName}`}
          </span>
          {preview.title && <span className="font-serif text-title-3">{preview.title}</span>}
          {withStory && <span className="ss-story line-clamp-3 whitespace-pre-line text-ink-story">{preview.story}</span>}
        </div>
      </section>
      <p className="flex gap-3">
        {lock}
        Your exact location stays private, and so do any names you added to the photo.
      </p>
      {notice}
      <Button variant="action" className="w-full" disabled={(preview.story !== null && !story) || pending} onClick={() => post(false)}>
        {pending ? "Checking your photo…" : "Post"}
      </Button>
      <p className="text-center text-caption text-ink-muted">You can remove it any time. It stays in your Journal.</p>
    </div>
  );
}

/** K12: "This one can't be posted", with its own reason, and Ask us to look again. */
function HeldStep({ entryId, held, titleRow }: { entryId: string; held: Held; titleRow: ReactNode }) {
  const [asked, setAsked] = useState(held.asked);
  const [pending, startPending] = useTransition();
  const text =
    held.reason === "hidden"
      ? { why: "We took this one off Explore because it didn't follow the rules for posting.", lookAgain: null }
      : HOLD_TEXT[held.reason];
  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/journal/${entryId}`} label="Your sunset" />
      <h1 className="font-serif text-title-1">This one can&apos;t be posted</h1>
      {titleRow}
      <p>{text.why}</p>
      <p>{STILL_YOURS}</p>
      <ButtonLink href={`/journal/${entryId}`} variant="action" className="w-full">
        Back to your sunset
      </ButtonLink>
      {text.lookAgain &&
        (asked ? (
          <p role="status" className="text-center">
            {LOOK_AGAIN_ASKED}
          </p>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => startPending(async () => setAsked(await lookAgainAction(entryId).catch(() => false)))}
            className="inline-flex min-h-12 items-center justify-center self-center text-label font-bold underline disabled:opacity-50"
          >
            {text.lookAgain}
          </button>
        ))}
    </div>
  );
}
