"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { ReactionChip } from "@/components/reaction-chip";
import { fieldClass, noticeClass } from "@/components/styles";
import type { MyAddition } from "@/lib/addition-input";
import {
  MAX_VISITOR_NAME_LENGTH,
  FRIEND_REACTIONS,
  REACTION_LABELS,
  visitorNameSchema,
  type PublicReactions,
  type ReactionKind,
} from "@/lib/reaction-input";
import { AddToStory, type AdditionDraft } from "./add-to-story";
import { SendSunsetCard, type SendSunsetCardProps } from "./send-sunset-card";

const OFFLINE = "Couldn't reach Sunset Soul. Check your connection and try again.";

/** "Sent! Louise will see your reaction and what you added to the story." */
export function sentMessage(owner: string, sent: { reacted: boolean; noted: boolean; added: boolean }): string {
  const parts: string[] = [];
  if (sent.reacted) parts.push("your reaction");
  if (sent.noted) parts.push(sent.reacted ? "note" : "your note");
  if (sent.added) parts.push("what you added to the story");
  if (!parts.length) return "Sent!";
  const last = parts.pop()!;
  return `Sent! ${owner} will see ${parts.length ? `${parts.join(", ")} and ${last}` : last}.`;
}

function draftFrom(addition: MyAddition | null): AdditionDraft {
  if (!addition) return { mode: "type", text: "", clip: null, heard: false };
  return {
    mode: addition.spoken ? "say" : "type",
    text: addition.text ?? "",
    clip: addition.spoken ? { durationMs: addition.durationMs ?? 0, url: null } : null,
    heard: false,
  };
}

/** An outlined "i" in a circle, for the gentle note under the name box (never red). */
function InfoIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="12" cy="12" r="9.25" />
      <path d="M12 11v5.5M12 7.75v.01" />
    </svg>
  );
}

// The friend's side of a Share Page (PRD 6.9a and 6.10e, shorter page decided November 28, 2026):
// "Tap to let Louise know you saw it" and the four emoji reactions in one row (December 26, 2026),
// and one reply box, "Write back to Louise", typed or said, with one Send. On a single sunset the
// box is Add to the story; a note sent before the November 28 change still counts in the thank-you.
// On a set page (4f-5) it's one reply for the whole set, and the box is saved as the set's note
// (typed only, for now).
//
// The first name (PRD 6.9a, December 5, 2026): everything works as soon as the page opens. A new
// friend's taps are held on the page and sent with Send, and the name box sits just above Send. Once
// this device has a name, taps are saved as they're made, and the box becomes "Sending as Maria ·
// Not you?". Personal links and set pages already know the name, so they never show the box.
export function Reactions({
  shareId,
  initial,
  initialAddition,
  ownerName,
  recipientToken = null,
  set = false,
  sendBack = null,
}: {
  shareId: string;
  initial: PublicReactions;
  initialAddition: MyAddition | null;
  ownerName: string | null;
  /** A personal link (4f-3): the person's name is known, and they were there. */
  recipientToken?: string | null;
  /** A set page (4f-5): `shareId` is the set's id, and it's always for the named person. */
  set?: boolean;
  /** "Send Louise a sunset" (Phase 4g, Build Spec 2.1): under "Sent!", or lower and quieter before. */
  sendBack?: SendSunsetCardProps | null;
}) {
  const [state, setState] = useState(initial);
  // A new friend's taps, held on the page until Send gives their name (PRD 6.9a).
  const [held, setHeld] = useState<ReactionKind[]>([]);
  const [nameInput, setNameInput] = useState("");
  // Send was tapped with no name: the gentle note under the box.
  const [nameMissing, setNameMissing] = useState(false);
  const nameField = useRef<HTMLInputElement>(null);
  // The name given on this page, before the server has it (read by callbacks, so also a ref).
  const givenName = useRef<string | null>(null);
  const [shownName, setShownName] = useState<string | null>(null);
  // "Not you?": the next request starts a new visitor on this device (see resolveVisitor).
  const fresh = useRef(false);
  const [draft, setDraft] = useState<AdditionDraft>(() =>
    set ? { mode: "type", text: initial.note ?? "", clip: null, heard: false } : draftFrom(initialAddition),
  );
  const [addition, setAddition] = useState(initialAddition);
  // The reply box folds into one "Sent!" line once sent, with Change to reopen it.
  const [sent, setSent] = useState(initial.note !== null || Boolean(initialAddition?.sent));
  const [lastSent, setLastSent] = useState({ reacted: initial.mine.length > 0, noted: initial.note !== null, added: Boolean(initialAddition?.sent) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The reaction just turned on plays its emoji's pop once.
  const [justTapped, setJustTapped] = useState<ReactionKind | null>(null);
  // A reaction was tapped on this page: "Got it. Now tap Send below." (PRD 6.9a).
  const [tapped, setTapped] = useState(false);

  const who = ownerName ?? "them";
  const owner = ownerName ?? "They";
  const knownName = state.name ?? shownName;
  // Personal links and set pages always know the name; otherwise the box shows until one is given.
  const needsName = !set && recipientToken === null && !knownName;
  const canChangeName = !set && recipientToken === null;
  // Taps are held while there's no name, and until held ones are sent (a Send that failed partway
  // has the name by then, but the rest of the taps still go with the next Send).
  const holding = needsName || held.length > 0;

  const identity = useCallback(
    (): Record<string, string> => ({
      ...(givenName.current && { name: givenName.current }),
      ...(recipientToken && { recipient: recipientToken }),
    }),
    [recipientToken],
  );
  // A recording sends the same, as form fields.
  const recordFields = useCallback((): Record<string, string> => ({ ...identity(), ...(fresh.current && { fresh: "1" }) }), [identity]);

  async function post(path: string, body: object): Promise<{ ok: boolean; body: Record<string, unknown> } | null> {
    const response = await fetch(`/s/${set ? "set/" : ""}${shareId}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, ...identity(), ...(fresh.current && { fresh: true }) }),
    }).catch(() => null);
    if (!response) return null;
    // The new visitor exists now; later requests use their cookie.
    if (response.ok) fresh.current = false;
    return { ok: response.ok, body: (await response.json().catch(() => ({}))) as Record<string, unknown> };
  }

  async function toggle(kind: ReactionKind) {
    setBusy(true);
    setError(null);
    const result = await post("reactions", { action: "toggle", kind });
    setBusy(false);
    if (!result) return setError(OFFLINE);
    if (!result.ok) return setError((result.body.error as string) ?? "That didn't work. Please try again.");
    setState(result.body as unknown as PublicReactions);
  }

  /** On, as the friend sees it: held taps until Send for a new friend, saved ones after that. */
  const isOn = (kind: ReactionKind) => (holding ? held.includes(kind) : state.mine.includes(kind));
  /** The count shown, with a held tap counted as if it were sent. */
  const shownCount = (kind: ReactionKind) =>
    state.counts[kind] + (holding ? Number(held.includes(kind)) - Number(state.mine.includes(kind)) : 0);

  function tap(kind: ReactionKind) {
    setJustTapped(isOn(kind) ? null : kind);
    setTapped(true);
    if (holding) {
      setHeld((h) => (h.includes(kind) ? h.filter((k) => k !== kind) : [...h, kind]));
      return;
    }
    void toggle(kind);
  }

  function notYou() {
    fresh.current = true;
    givenName.current = null;
    setShownName(null);
    setNameInput("");
    setNameMissing(false);
    setHeld([]);
    // What the page showed was the other person's; start this person with nothing chosen.
    setState((s) => ({ ...s, mine: [], note: null, name: null }));
    if (state.note !== null || addition?.sent) {
      setAddition(null);
      setDraft(draftFrom(null));
    }
    requestAnimationFrame(() => nameField.current?.focus());
  }

  const spoken = draft.mode === "say" && draft.clip !== null;
  const additionText = draft.text.trim();
  // On a set page the box is the set's note.
  const noteChanged = set && additionText !== (state.note ?? "");
  // Something to send: a new or changed addition, or one being cleared.
  const additionChanged =
    !set &&
    (spoken || additionText !== "" ? !addition?.sent || additionText !== (addition.text ?? "") || spoken !== addition.spoken : addition !== null);
  // The held taps that differ from what the server has.
  const heldChanges = holding ? FRIEND_REACTIONS.filter((k) => held.includes(k) !== state.mine.includes(k)) : [];

  async function sendAll() {
    setBusy(true);
    setError(null);
    // Held taps first: the first request gives the name, so the rest go to the same visitor.
    for (const kind of heldChanges) {
      const result = await post("reactions", { action: "toggle", kind });
      if (!result || !result.ok) {
        setBusy(false);
        return setError(result ? ((result.body.error as string) ?? "That didn't work. Please try again.") : OFFLINE);
      }
      setState(result.body as unknown as PublicReactions);
    }
    setHeld([]);
    const reacted = heldChanges.length > 0 ? held.length > 0 : state.mine.length > 0;
    let noted = state.note !== null;
    if (noteChanged) {
      const result = await post("reactions", { action: "note", note: draft.text });
      if (!result || !result.ok) {
        setBusy(false);
        return setError(result ? ((result.body.error as string) ?? "That didn't work. Please try again.") : OFFLINE);
      }
      const reactions = result.body as unknown as PublicReactions;
      setState(reactions);
      setDraft((d) => ({ ...d, text: reactions.note ?? "" }));
      noted = reactions.note !== null;
    }
    let added = Boolean(addition?.sent);
    if (additionChanged) {
      const result = await post("additions", { text: draft.text, spoken });
      if (!result || !result.ok) {
        setBusy(false);
        // The words and recording stay on the page, so nothing is lost.
        return setError(result ? ((result.body.error as string) ?? "Couldn't send. Try again.") : "Couldn't send. Try again.");
      }
      const saved = (result.body.addition as MyAddition | null) ?? null;
      setAddition(saved);
      if (!saved) setDraft(draftFrom(null));
      else if (!saved.spoken) setDraft((d) => ({ ...d, clip: null, heard: false }));
      added = Boolean(saved?.sent);
    }
    setBusy(false);
    setSent(true);
    setLastSent({ reacted, noted, added });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!noteChanged && !additionChanged && heldChanges.length === 0) {
      // Nothing new: just fold the boxes away again if something was sent before.
      if (state.note !== null || addition?.sent || state.mine.length > 0) {
        setLastSent({ reacted: state.mine.length > 0, noted: state.note !== null, added: Boolean(addition?.sent) });
        setSent(true);
      } else {
        setError(`Tap a reaction or write back to ${who} first.`);
      }
      return;
    }
    if (needsName) {
      const parsed = visitorNameSchema.safeParse(nameInput);
      if (!parsed.success) {
        // Everything the friend chose or wrote stays as it is.
        setNameMissing(true);
        nameField.current?.focus();
        return;
      }
      givenName.current = parsed.data;
      setShownName(parsed.data);
    }
    void sendAll();
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="reactions-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="reactions-heading" className="font-serif text-title-3">
            Tap to let {who} know you saw {set ? "them" : "it"}
          </h2>
          <p className="text-caption text-ink-muted">{set ? "One reply for the whole set. Choose one or more." : "Choose one or more."}</p>
        </div>
        {/* One row of four (PRD 6.9a, decided November 28, 2026), the same four everywhere (#99, M9). */}
        <div className="grid grid-cols-4 gap-2">
          {FRIEND_REACTIONS.map((kind) => (
            <ReactionChip
              key={kind}
              kind={kind}
              label={REACTION_LABELS[kind]}
              count={shownCount(kind)}
              selected={isOn(kind)}
              animate={justTapped === kind && isOn(kind)}
              disabled={busy}
              onClick={() => tap(kind)}
            />
          ))}
        </div>
        {/* Friends still tap Send (K9); once the reply has folded away, taps are saved as made. */}
        {tapped && !sent && FRIEND_REACTIONS.some(isOn) && (
          <p role="status">
            Got it. Now tap <strong>Send</strong> below.
          </p>
        )}
      </section>

      {sent ? (
        <div className="flex flex-col items-start gap-1">
          <p role="status">{sentMessage(owner, lastSent)}</p>
          <button type="button" onClick={() => setSent(false)} className="inline-flex min-h-12 items-center text-label underline">
            Change
          </button>
          {sendBack && (
            <div className="mt-3 w-full">
              <SendSunsetCard {...sendBack} primary />
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <AddToStory
            shareId={shareId}
            ownerName={who}
            heading={!set}
            allowVoice={!set}
            draft={draft}
            onChange={setDraft}
            recordFields={recordFields}
            disabled={busy}
          />

          {needsName && (
            <div className="flex flex-col gap-1">
              <label htmlFor="visitor-name" className="text-label font-bold">
                Your first name
              </label>
              <p id="visitor-name-help" className="text-caption text-ink-muted">
                So {ownerName ?? "they"} know{ownerName ? "s" : ""} who it&apos;s from.
              </p>
              <input
                ref={nameField}
                id="visitor-name"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (nameMissing) setNameMissing(false);
                }}
                maxLength={MAX_VISITOR_NAME_LENGTH}
                autoComplete="given-name"
                aria-describedby={nameMissing ? "visitor-name-help visitor-name-note" : "visitor-name-help"}
                aria-invalid={nameMissing || undefined}
                className={`${fieldClass} mt-1`}
              />
              {nameMissing && (
                <p id="visitor-name-note" role="status" className={`${noticeClass} mt-1 flex items-start gap-2`}>
                  <InfoIcon />
                  <span>Add your first name so {ownerName ?? "they"} know{ownerName ? "s" : ""} it&apos;s from you.</span>
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Button type="submit" variant="action" disabled={busy} className="w-full">
              Send
            </Button>
            {knownName && (
              <p className="text-caption text-ink-muted">
                Sending as {knownName}
                {canChangeName ? (
                  <>
                    {" · "}
                    <button type="button" onClick={notYou} disabled={busy} className="inline-flex min-h-12 items-center underline">
                      Not you?
                    </button>
                  </>
                ) : (
                  "."
                )}
              </p>
            )}
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className={noticeClass}>
          {error}
        </p>
      )}

      {sendBack && !sent && <SendSunsetCard {...sendBack} primary={false} />}
    </div>
  );
}
