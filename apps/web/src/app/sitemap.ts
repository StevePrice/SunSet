import type { MetadataRoute } from "next";
import { LEGAL_UPDATED } from "@/components/legal-page";
import { FAQ_UPDATED } from "@/lib/faq-content";
import { SITE_HOST } from "@/lib/site";

// The public pages, the only ones listed in search (Build Spec SEO and AEO, section 3). Never Share
// Pages. Each date is when that page's words last changed: change it with the words.
const HOME_UPDATED = new Date("2026-12-27");

export default function sitemap(): MetadataRoute.Sitemap {
  const site = `https://${SITE_HOST}`;
  return [
    { url: `${site}/`, lastModified: HOME_UPDATED },
    { url: `${site}/faq`, lastModified: FAQ_UPDATED },
    { url: `${site}/privacy`, lastModified: new Date(LEGAL_UPDATED) },
    { url: `${site}/terms`, lastModified: new Date(LEGAL_UPDATED) },
  ];
}
