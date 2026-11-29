import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // The site lives at www.sunsetsoul.app. The other two addresses are attached to the same Worker
  // (wrangler.jsonc routes) only to send people on to www with the same path and query string, so
  // links already sent from staging.sunsetsoul.app keep working. Done here rather than with a
  // Cloudflare redirect rule so it's in the repo, deployed with the app, and tested.
  async redirects() {
    return ["staging.sunsetsoul.app", "sunsetsoul.app"].map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: "https://www.sunsetsoul.app/:path*",
      permanent: true,
    }));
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
