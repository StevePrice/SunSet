// Claude calls for AI Story Capture. Questions use Haiku with thinking off, for speed. Stories use
// Sonnet: in the comparison on the guide's worked examples, Haiku added details the user never
// said, which the guide forbids. STORY_MODEL overrides it.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { StoryTurn } from "@/db/schema";
import {
  FOLLOW_UP_PROMPT,
  followUpSchema,
  interviewText,
  OPENERS_PROMPT,
  openersSchema,
  SAID_PROMPT,
  saidInput,
  saidSchema,
  storyPrompt,
  storySchema,
  MOMENT_PROMPT,
  momentInput,
  momentSchema,
  PHOTO_TITLE_PROMPT,
  TITLE_PROMPT,
  titleInput,
  titleSchema,
  skyMomentNote,
  type StoryStyle,
} from "./prompts";
import type { SkyMoment } from "@/lib/sky-moment";
import { sceneSchema } from "@sunset/scoring";

export const QUESTION_MODEL = "claude-haiku-5-5";
export const DEFAULT_STORY_MODEL = "claude-sonnet-5-5";

export type Usage = { inputTokens: number; outputTokens: number };
export type AiEnv = { ANTHROPIC_API_KEY: string; STORY_MODEL?: string };

/** The model declined; the caller falls back (fixed questions, or the user's own words). */
export class StoryAiError extends Error {}

type Content = Anthropic.Messages.MessageParam["content"];

const image = (jpeg: ArrayBuffer) =>
  ({
    type: "image",
    source: { type: "base64", media_type: "image/jpeg", data: Buffer.from(jpeg).toString("base64") },
  }) as const;

async function ask<S extends z.ZodType>(
  env: AiEnv,
  options: { model: string; system: string; content: Content; schema: S; fast: boolean },
): Promise<{ output: z.infer<S>; usage: Usage }> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 45_000 });
  const response = await client.messages.parse({
    model: options.model,
    max_tokens: 4000,
    system: options.system,
    ...(options.fast && { thinking: { type: "disabled" } }),
    output_config: { effort: "low", format: zodOutputFormat(options.schema) },
    messages: [{ role: "user", content: options.content }],
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new StoryAiError(`No usable answer (stop_reason ${response.stop_reason}).`);
  }
  return {
    output: response.parsed_output as z.infer<S>,
    usage: { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens },
  };
}

export async function openingQuestions(env: AiEnv, photo: ArrayBuffer, asked: string[], moment: SkyMoment = "sunset") {
  const already = asked.length ? `Already asked:\n${asked.map((q) => `- ${q}`).join("\n")}` : "Nothing asked yet.";
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: OPENERS_PROMPT,
    content: [image(photo), { type: "text", text: `${already}\n\nWrite three opening questions for this photo.${skyMomentNote(moment)}` }],
    schema: openersSchema,
    fast: true,
  });
  const questions = output.questions.map((q) => q.trim()).filter(Boolean).slice(0, 3);
  if (questions.length < 3) throw new StoryAiError("Fewer than three questions.");
  return { questions, usage };
}

export async function followUp(env: AiEnv, turns: StoryTurn[], asked: string[]) {
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: FOLLOW_UP_PROMPT,
    content: [{ type: "text", text: `${interviewText(turns, asked)}\n\nWrite the next follow-up question.` }],
    schema: followUpSchema,
    fast: true,
  });
  return { ...output, question: output.question.trim(), usage };
}

export async function writeStory(
  env: AiEnv,
  style: StoryStyle,
  turns: StoryTurn[],
  photo: ArrayBuffer | null,
  detected: string[],
  moment: SkyMoment = "sunset",
) {
  const withPhoto = style === "crafted-photo" && photo;
  const detectedText = withPhoto && detected.length ? `\n\nStriking in the photo: ${detected.join(" ")}` : "";
  const text = `${interviewText(turns)}${detectedText}\n\nWrite the story.${skyMomentNote(moment)}`;
  const { output, usage } = await ask(env, {
    model: env.STORY_MODEL || DEFAULT_STORY_MODEL,
    system: storyPrompt(style),
    content: withPhoto ? [image(photo), { type: "text", text }] : [{ type: "text", text }],
    schema: storySchema,
    fast: false,
  });
  return { story: output.story.trim(), title: output.title.trim(), caption: output.caption.trim(), usage };
}

/** Cleans the spoken answers for "What you said"; one cleaned answer per spoken answer, in order. */
export async function cleanTranscripts(env: AiEnv, spoken: string[]) {
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: SAID_PROMPT,
    content: [{ type: "text", text: saidInput(spoken) }],
    schema: saidSchema,
    fast: true,
  });
  if (output.answers.length !== spoken.length) throw new StoryAiError("Wrong number of cleaned answers.");
  return { answers: output.answers, usage };
}

const cleanTitle = (title: string) => title.trim().replace(/^["'“”‘’]+|["'“”‘’.!]+$/g, "");

/** A short title from the photo, for a sunset saved without a story. */
export async function suggestTitleFromPhoto(env: AiEnv, photo: ArrayBuffer, moment: SkyMoment = "sunset") {
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: PHOTO_TITLE_PROMPT,
    content: [image(photo), { type: "text", text: `Suggest a title for this photo.${skyMomentNote(moment)}` }],
    schema: titleSchema,
    fast: true,
  });
  const title = cleanTitle(output.title);
  if (!title) throw new StoryAiError("Empty title.");
  return { title, usage };
}

/** A short title from the person's own words (Haiku: quick, and it only names what they said). */
export async function suggestTitle(env: AiEnv, story: string, moment: SkyMoment = "sunset") {
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: TITLE_PROMPT,
    content: [{ type: "text", text: `${titleInput(story)}${skyMomentNote(moment)}` }],
    schema: titleSchema,
    fast: true,
  });
  const title = cleanTitle(output.title);
  if (!title) throw new StoryAiError("Empty title.");
  return { title, usage };
}

/**
 * Rarity levels, step 2: whether the owner's story shows a meaningful moment, with a short reason
 * and a few-word label for the reveal. Text only (Haiku): the photo isn't sent again.
 */
export async function checkMoment(env: AiEnv, input: { story: string; names: string[]; photoClues: string | null }) {
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: MOMENT_PROMPT,
    content: [{ type: "text", text: momentInput(input) }],
    schema: momentSchema,
    fast: true,
  });
  const reason = output.reason.trim().replace(/\s+/g, " ").slice(0, 200);
  const label = output.label.trim().replace(/[.!]+$/, "").slice(0, 80);
  return { moment: output.moment && reason !== "", reason, label, usage };
}

// Explore (MVP PRD 6.14): photos of children are never allowed. The child check runs once, when
// the owner first taps Post, and anything but a clear "no" holds the photo back. It isn't story
// help, so it runs even with AI story help off (the privacy policy says every posted photo is checked).
// The child check before a photo goes on Explore (PRD 6.14, beta fix #95). It holds a photo only
// when there is a person who is, or may be, a child. A shape too unclear to call a person passes:
// "when in doubt, say possible" held back photos with nobody in them. An adult-only photo passes
// here, and its owner still confirms there are no children (K11).
export const CHILD_CHECK_PROMPT = `You check photos before they are shown to other people on Sunset Soul, an app for sunset photos. Photos of children are never allowed.

Report one of:
- "none": no people are visible. Trees, rocks, posts, birds, boats, buildings and shadows are not people.
- "unclear": there is a shape you can't tell is a person at all, because it is too small, too far away, too dark or too blurry.
- "adults": every person visible is clearly an adult.
- "child": a person is clearly a child, or is recognizably a person who could be a child (a small figure next to adults, a child's hand, or a person whose age you can't tell).

Only choose "child" when you can see a person. Never identify anyone, guess who they are, or describe how they look.`;

const childCheckSchema = z.object({ people: z.enum(["none", "unclear", "adults", "child"]) });

/** "none" (it can go on Explore), or "child" (it is held back). Throws when the check couldn't run. */
export async function checkForChildren(env: AiEnv, photo: ArrayBuffer) {
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: CHILD_CHECK_PROMPT,
    content: [image(photo), { type: "text", text: "Who is in this photo?" }],
    schema: childCheckSchema,
    fast: true,
  });
  return { result: output.people === "child" ? ("child" as const) : ("none" as const), usage };
}

// Send Louise a sunset (Phase 4g, Build Spec 1.4): the scorer's "is this a sunset, is it safe"
// check, on its own, for a photo a friend sends back. Its two fields are the scorer's own, so the
// rules match: sunrises pass (MVP PRD 6.11e), and people in front of the sky never fail it.
export const SENT_BACK_CHECK_PROMPT = `You check photos that friends send each other on Sunset Soul, an app for sunset and sunrise photos. Look at the photo and report two things.

is_sunset: true when a sunset or sunrise sky is a prominent part of the photo, including when people, pets or objects stand in front of it (a silhouette against the sun, a couple on a beach, a portrait in golden-hour light, a group watching the sky). People in a sunset photo never make it false. False only when there is no sunset or sunrise sky, or the sky is a small, incidental part: indoors, food, screenshots, documents, or a close-up of a face or object with only a sliver of sky.

content_flag: "none" unless the photo contains sexual or violent content, or something else unsuitable to send to someone.

Never identify anyone, guess who they are, or describe how they look.`;

const sentBackCheckSchema = sceneSchema.pick({ is_sunset: true, content_flag: true });

/** "ok" for a safe sunset or sunrise, else "rejected". Throws when the check couldn't run. */
export async function checkSentBack(env: AiEnv, photo: ArrayBuffer) {
  const { output, usage } = await ask(env, {
    model: QUESTION_MODEL,
    system: SENT_BACK_CHECK_PROMPT,
    content: [image(photo), { type: "text", text: "Is this a sunset or sunrise photo, and is it safe to send?" }],
    schema: sentBackCheckSchema,
    fast: true,
  });
  return { verdict: output.is_sunset && output.content_flag === "none" ? ("ok" as const) : ("rejected" as const), usage };
}
