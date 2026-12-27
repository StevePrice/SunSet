/* eslint-disable @next/next/no-img-element -- the photo is already resized for the card (public/home); next/image optimisation isn't set up on Workers. */
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { HomeVisit } from "@/components/home-visit";
import { LiveSunsetLine } from "@/components/live-sunset-line";
import { publicContainer as container, PublicFooter, PublicHeader, StartButton } from "@/components/public-page";
import { StructuredData } from "@/components/structured-data";
import { colors } from "@/lib/design-tokens.generated";
import { getCurrentUser } from "@/lib/auth";
import { CONTACT_EMAIL, PUBLIC_ROBOTS, SITE_HOST } from "@/lib/site";
import { sunsetPlace } from "@/lib/sunset-places";

// The homepage (Homepage Build Spec): what Sunset Soul is, how it works, and Start your own
// Journal. For new visitors: signed-in people go straight to their Journal, unless they came from
// the app (About Sunset Soul and Home page, ?from=app; PRD 6.13a, L2): then Your Journal and Go to
// your Journal take the place of Sign in and Start your own Journal, and the visit isn't counted.
// Always dark, with one cream section, whatever the phone's setting.

const TITLE = "Sunset Soul · Keep your sunsets and the stories behind them";
const DESCRIPTION =
  "Save a sunset you love, tell the story in your own words or voice, and share it with the people who matter.";
const SITE = `https://${SITE_HOST}`;

// Labels for search engines and AI tools (Build Spec SEO and AEO, section 5). First names only, as
// in About Sunset Soul. Never ratings or reviews until there are real ones.
const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Sunset Soul",
    url: SITE,
    logo: `${SITE}/icons/icon-512.png`,
    email: CONTACT_EMAIL,
    founder: [
      { "@type": "Person", name: "Louise", jobTitle: "Product management" },
      { "@type": "Person", name: "Steve", jobTitle: "Data science" },
    ],
  },
  { "@context": "https://schema.org", "@type": "WebSite", name: "Sunset Soul", url: SITE },
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Sunset Soul",
    url: SITE,
    description: DESCRIPTION,
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any web browser",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const { env } = await getCloudflareContext({ async: true });
  const site = env.BETTER_AUTH_URL;
  const image = { url: `${site}/og-home.jpg`, type: "image/jpeg", width: 1200, height: 630, alt: "A golden sunset over the ocean" };
  return {
    title: TITLE,
    description: DESCRIPTION,
    robots: PUBLIC_ROBOTS,
    // One address for search, whatever UTM tags a link carries.
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: "Sunset Soul", url: site, title: TITLE, description: DESCRIPTION, images: [image] },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [image.url] },
  };
}

// Browser chrome stays navy, like the page, even in light mode.
export const viewport: Viewport = { colorScheme: "dark", themeColor: colors.dark.surfacePage };

export default async function Home(props: PageProps<"/">) {
  const searchParams = await props.searchParams;
  const signedIn = Boolean(await getCurrentUser().catch(() => null));
  if (signedIn && searchParams.from !== "app") redirect("/journal");

  // After You → Delete my account.
  const deleted = searchParams.deleted === "1";
  const place = sunsetPlace(new Date())?.name ?? null;

  return (
    <div data-homepage className="ss-theme-dark flex flex-1 flex-col bg-surface text-ink">
      {!signedIn && <HomeVisit />}
      <StructuredData data={STRUCTURED_DATA} />
      <PublicHeader signedIn={signedIn} />

      <main className="flex flex-1 flex-col">
        {deleted && (
          <div className={`${container} pt-6`}>
            <p role="status" className="rounded-ss-md bg-surface-raised p-4">
              Your account and all your sunsets have been deleted.
            </p>
          </div>
        )}

        <section
          aria-labelledby="home-heading"
          className={`${container} grid gap-10 py-10 min-[900px]:grid-cols-2 min-[900px]:items-center min-[900px]:gap-16 min-[900px]:py-24`}
        >
          <div className="flex flex-col gap-6">
            <h1 id="home-heading" className="text-display min-[900px]:text-[4rem] min-[900px]:leading-[1.08]">
              Keep your sunsets and the stories behind them.
            </h1>
            <p className="text-body text-ink-story min-[900px]:max-w-[30rem]">{DESCRIPTION}</p>
            <StartButton from="hero" signedIn={signedIn} />
            {/* On desktop the live line sits under the words; on phones, under the card. */}
            <div className="hidden min-[900px]:block min-[900px]:pt-6">
              <LiveSunsetLine initialPlace={place} />
            </div>
          </div>
          <div className="flex flex-col gap-8">
            <ExampleCard />
            <div className="min-[900px]:hidden">
              <LiveSunsetLine initialPlace={place} />
            </div>
          </div>
        </section>

        <section aria-labelledby="steps-heading" className="ss-theme-light bg-surface py-14 min-[900px]:py-24">
          <div className={container}>
            <h2 id="steps-heading" className="text-center text-title-1 min-[900px]:text-[3rem] min-[900px]:leading-[1.15]">
              Three simple steps. A memory to keep.
            </h2>
            <ol className="mt-12 grid gap-12 min-[900px]:mt-16 min-[900px]:grid-cols-3 min-[900px]:gap-10">
              {STEPS.map((step) => (
                <li key={step.title} className="flex flex-col items-center gap-3 text-center">
                  <span className="mb-2 inline-flex size-19 items-center justify-center rounded-full bg-surface-raised text-ink">
                    {step.icon}
                  </span>
                  <h3 className="text-title-2">{step.title}</h3>
                  <p className="max-w-[22rem] text-body text-ink-story">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="closing-heading" className="py-16 min-[900px]:py-28">
          <div className={`${container} flex flex-col items-center gap-6 text-center`}>
            <h2 id="closing-heading" className="text-title-1 min-[900px]:text-[3rem] min-[900px]:leading-[1.15]">
              Have a sunset photo you love?
            </h2>
            <p className="max-w-[44rem] text-body text-ink-story">
              Start with one you already have. Keep it private, or share it with someone special.
            </p>
            <StartButton from="closing" signedIn={signedIn} centered />
            {/* PRD 6.13c: a quiet way to the FAQ, a text link so the button stays the one main action. */}
            <p className="text-body text-ink-story">
              Have questions?{" "}
              <Link href="/faq?from=home_closing" className="font-bold underline">
                Read the FAQ
              </Link>
              .
            </p>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

/** The example sunset: a cream card with a real photo (Louise's Carlsbad ocean sunset). No play button. */
function ExampleCard() {
  return (
    <figure className="ss-theme-light flex flex-col gap-3 rounded-[1.5rem] bg-surface p-3 min-[900px]:rounded-[1.75rem] min-[900px]:p-4">
      <img
        src="/home/hero-ocean-sunset.jpg"
        alt="A golden sunset over the ocean, through garden branches"
        width={960}
        height={676}
        fetchPriority="high"
        className="aspect-[1.42] w-full rounded-ss-md object-cover"
      />
      <figcaption className="flex flex-col gap-1 px-2 pb-3">
        <p className="font-serif text-title-2 font-semibold">One more moment together</p>
        <p className="text-caption text-ink-muted">Carlsbad, California</p>
        <p className="mt-3 font-serif text-body text-ink-story">
          We stopped on our evening walk, just long enough to watch the last of the light fall over the ocean.
        </p>
      </figcaption>
    </figure>
  );
}

const iconProps = {
  "aria-hidden": true,
  width: 28,
  height: 28,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const STEPS = [
  {
    title: "Add a sunset",
    text: "Choose one from your photos, or take one while you're watching.",
    icon: (
      <svg {...iconProps}>
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
    ),
  },
  {
    title: "Add your story",
    text: "Type it, or tell it in your own voice. We'll write it down for you.",
    icon: (
      <svg {...iconProps}>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </svg>
    ),
  },
  {
    title: "Share it with someone you love",
    text: "They can react and add to the story. No app needed.",
    icon: (
      <svg {...iconProps}>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    ),
  },
];
