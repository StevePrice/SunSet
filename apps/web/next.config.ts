import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { siteRedirects } from "./src/lib/site";

const nextConfig: NextConfig = {
  // The site lives at www.sunsetsoulstories.com. The other addresses (the bare domain and every
  // sunsetsoul.app address) are attached to the same Worker (wrangler.jsonc routes) only to send
  // people on to www with the same path and query string, so links already sent keep working. Done
  // here rather than with a Cloudflare redirect rule so it's in the repo, deployed with the app,
  // and tested (src/lib/site.test.ts).
  async redirects() {
    return siteRedirects();
  },
  // Share Pages, and their photos, recordings and join links, never in search, even if a page's
  // metadata is missed (Keep Private Pages Out of Search, 2.2 and 2.3).
  async headers() {
    return [{ source: "/s/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  // Workspace packages ship TypeScript source.
  transpilePackages: ["@sunset/db", "@sunset/scoring"],
  // Cache Components and partial prerendering are off: on the Workers runtime (OpenNext) pages
  // using them hang. Revisit when OpenNext supports them.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Makes Cloudflare bindings (Hyperdrive, R2, Workers AI) available to `next dev`. Only in dev: the
// Workers AI binding is always remote, and connecting to it during `next build` needs a Cloudflare
// login, which CI doesn't have.
export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) initOpenNextCloudflareForDev();
  return nextConfig;
}
