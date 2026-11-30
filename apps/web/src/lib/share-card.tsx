/* eslint-disable @next/next/no-img-element -- rendered by Satori, not the browser. */
// The two images made for a share, rendered with next/og and cached in R2 under a hash of their
// content, so each is only redrawn when something on it changes:
// - the share card that link previews show (1200×630, the Open Graph size), and
// - the vertical Stories card (1080×1920) that the share sheet attaches.
// Colours, fonts and the logo come from the design system (generated token and asset
// modules), since Satori can't read CSS variables. The cards are always dark: they sit on photos.
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { colors } from "@/lib/design-tokens.generated";
import { formatTakenAt } from "@/lib/format";
import {
  atkinsonBoldBase64,
  atkinsonRegularBase64,
  frauncesRegularBase64,
  frauncesSemiBoldBase64,
  logoHorizontalForDarkBackgroundsSvg,
} from "@/lib/og-assets.generated";
import type { PublicShare } from "@/lib/shares";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
export const STORIES_WIDTH = 1080;
export const STORIES_HEIGHT = 1920;
// Bump when the layout changes, so cached cards are redrawn.
const LAYOUT_VERSION = "5";
const MAX_CARD_STORY = 140;
const MAX_STORIES_STORY = 280;

export type CardKind = "card" | "stories";

export type CardContent = {
  story: string | null;
  byline: string;
};

export type StoriesContent = CardContent & { title: string | null };

export function shareByline(share: Pick<PublicShare, "ownerName" | "takenAt" | "timeZone" | "place">): string {
  return [share.ownerName, formatTakenAt(share.takenAt, share.timeZone), share.place].filter(Boolean).join(" · ");
}

function shorten(text: string | null, max: number): string | null {
  return text && text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function cardStory(share: PublicShare): string | null {
  // The caption is written for strangers, so it's preferred over the private story.
  return (share.caption ?? share.story)?.replace(/\s+/g, " ").trim() || null;
}

export function cardContent(share: PublicShare): CardContent {
  return {
    story: shorten(cardStory(share), MAX_CARD_STORY),
    byline: shareByline(share),
  };
}

/** The Stories card has room for the title and a longer story. */
export function storiesCardContent(share: PublicShare): StoriesContent {
  return {
    title: share.title?.trim() || null,
    story: shorten(cardStory(share), MAX_STORIES_STORY),
    byline: shareByline(share),
  };
}

/** Short hash of everything drawn on the image; part of its URL and R2 key. */
export async function cardVersion(content: CardContent | StoriesContent, kind: CardKind = "card"): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify([LAYOUT_VERSION, kind, content]));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Satori draws in image pixels; the design system's sizes are in points on a phone. Each card has
// one scale factor (pixels per point), and every size on it is written in points and multiplied by
// it, so the logo, insets and text keep the design's proportions:
// - link card (1200×630): 2 px/pt, about how much a phone's link preview enlarges it;
// - Stories card (1080×1920): 2.75 px/pt, since it fills a ~393pt-wide phone screen (1080 / 393).
// The inset is how far the logo (top-left) and the text (bottom) sit from the edges
// (LOGO-USAGE.md: 12pt, 24pt on full-screen Stories cards).
export type CardLayout = { width: number; height: number; scale: number; inset: number };
export const CARD_LAYOUT: CardLayout = { width: CARD_WIDTH, height: CARD_HEIGHT, scale: 2, inset: 12 };
export const STORIES_LAYOUT: CardLayout = { width: STORIES_WIDTH, height: STORIES_HEIGHT, scale: 2.75, inset: 24 };

// The horizontal logo with the "Sunset Soul" name (PRD 6.12c, design system README), in points:
// 26pt tall on a chip of photo scrim with 12pt corners, so people who see a shared sunset can find
// the app. The SVG's viewBox is 826×221, with a little space of its own around the logo.
export const LOGO_PT = { height: 26, padX: 10, padY: 8, radius: 12 } as const;
const LOGO_RATIO = 826 / 221;

/** Where the logo's scrim chip sits on a card, in image pixels. */
export function logoChipBox(layout: CardLayout) {
  const px = (pt: number) => pt * layout.scale;
  const logoWidth = LOGO_PT.height * LOGO_RATIO;
  return {
    left: px(layout.inset),
    top: px(layout.inset),
    width: px(logoWidth + 2 * LOGO_PT.padX),
    height: px(LOGO_PT.height + 2 * LOGO_PT.padY),
    radius: px(LOGO_PT.radius),
    logoWidth: px(logoWidth),
    logoHeight: px(LOGO_PT.height),
  };
}

const ink = colors.dark.ink;
const sunken = colors.dark.surfaceSunken;
// Darkens the top behind the logo and the bottom behind the text, so it reads without shadows.
const photoGradient = (topEnd: number, bottomStart: number) =>
  `linear-gradient(to bottom, ${colors.dark.photoScrim} 0%, ${sunken}00 ${topEnd}%, ${sunken}00 ${bottomStart}%, ${sunken}E6 100%)`;

const photoSrc = (photo: ArrayBuffer) => `data:image/jpeg;base64,${Buffer.from(photo).toString("base64")}`;
const logoSrc = `data:image/svg+xml;base64,${Buffer.from(logoHorizontalForDarkBackgroundsSvg).toString("base64")}`;

type Fonts = NonNullable<NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]>;
let fontCache: Fonts | undefined;
function fonts(): Fonts {
  const data = (b64: string) => {
    const buf = Buffer.from(b64, "base64");
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  };
  fontCache ??= [
    { name: "Fraunces", data: data(frauncesRegularBase64), weight: 400, style: "normal" },
    { name: "Fraunces", data: data(frauncesSemiBoldBase64), weight: 600, style: "normal" },
    { name: "Atkinson Hyperlegible", data: data(atkinsonRegularBase64), weight: 400, style: "normal" },
    { name: "Atkinson Hyperlegible", data: data(atkinsonBoldBase64), weight: 700, style: "normal" },
  ];
  return fontCache;
}

/** The logo with its name in the card's top-left corner, on its photo-scrim chip. */
function LogoChip({ layout }: { layout: CardLayout }) {
  const box = logoChipBox(layout);
  return (
    <div
      style={{
        position: "absolute",
        top: box.top,
        left: box.left,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: box.width,
        height: box.height,
        borderRadius: box.radius,
        backgroundColor: colors.dark.photoScrim,
      }}
    >
      <img src={logoSrc} alt="Sunset Soul" width={box.logoWidth} height={box.logoHeight} />
    </div>
  );
}

/** The bottom of a card: the title and story across the full width, then the byline. No score
 * goes on a share image (Phase 4e: the score is only in Score details on Entry Detail). */
function BottomText({ layout, gap, byline, children }: {
  layout: CardLayout;
  gap: number;
  byline: string;
  children: ReactNode;
}) {
  const inset = layout.inset * layout.scale;
  return (
    <div
      style={{
        position: "absolute",
        left: inset,
        right: inset,
        bottom: inset,
        display: "flex",
        flexDirection: "column",
        gap: gap * layout.scale,
        color: ink,
      }}
    >
      {children}
      <div style={{ display: "flex", fontFamily: "Atkinson Hyperlegible", fontSize: 13 * layout.scale }}>{byline}</div>
    </div>
  );
}

export function renderCard(content: CardContent, photo: ArrayBuffer): Promise<ArrayBuffer> {
  const layout = CARD_LAYOUT;
  const pt = (n: number) => n * layout.scale;
  const response = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", backgroundColor: colors.dark.surfacePage }}>
        <img src={photoSrc(photo)} alt="" width={CARD_WIDTH} height={CARD_HEIGHT} style={{ position: "absolute", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: photoGradient(30, 40) }} />
        <LogoChip layout={layout} />
        <BottomText layout={layout} gap={6} byline={content.byline}>
          {content.story && <div style={{ fontFamily: "Fraunces", fontSize: pt(20), lineHeight: 1.3 }}>{content.story}</div>}
        </BottomText>
      </div>
    ),
    { width: CARD_WIDTH, height: CARD_HEIGHT, fonts: fonts() },
  );
  return response.arrayBuffer();
}

export function renderStoriesCard(content: StoriesContent, photo: ArrayBuffer): Promise<ArrayBuffer> {
  const layout = STORIES_LAYOUT;
  const pt = (n: number) => n * layout.scale;
  const response = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", backgroundColor: colors.dark.surfacePage }}>
        <img
          src={photoSrc(photo)}
          alt=""
          width={STORIES_WIDTH}
          height={STORIES_HEIGHT}
          style={{ position: "absolute", objectFit: "cover" }}
        />
        <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: photoGradient(15, 45) }} />
        <LogoChip layout={layout} />
        <BottomText layout={layout} gap={9} byline={content.byline}>
          {content.title && (
            <div style={{ fontFamily: "Fraunces", fontSize: pt(26), lineHeight: 1.15, fontWeight: 600 }}>{content.title}</div>
          )}
          {content.story && <div style={{ fontFamily: "Fraunces", fontSize: pt(17), lineHeight: 1.4 }}>{content.story}</div>}
        </BottomText>
      </div>
    ),
    { width: STORIES_WIDTH, height: STORIES_HEIGHT, fonts: fonts() },
  );
  return response.arrayBuffer();
}
