import type { MetadataRoute } from "next";
import { SITE_HOST } from "@/lib/site";

// robots.txt (Keep Private Pages Out of Search, section 3). Search engines may open Share Pages, so
// they see the noindex there and leave them out; robots.txt can't hide a page, only stop a crawler
// reading it. AI crawlers, some of which collect pages to train on and don't follow noindex, are
// kept off Share Pages (/s/) altogether. They may read the public pages: being quoted in AI answers
// is the point of those. Link preview bots (iMessage, WhatsApp, Facebook ...) aren't named, so
// shared links keep their pictures.

/** The AI crawlers kept off Share Pages. Google-Extended and Applebot-Extended are permissions, not crawlers. */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "meta-externalagent",
  "Amazonbot",
];

const PRIVATE = ["/api/", "/journal", "/join"];

export default function robots(): MetadataRoute.Robots {
  // A crawler follows only the group that names it, so the AI group repeats the general rules.
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: [...PRIVATE, "/s/"] },
    ],
    sitemap: `https://${SITE_HOST}/sitemap.xml`,
  };
}
