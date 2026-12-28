// The Worker: OpenNext's Next.js app, plus the cron trigger in wrangler.jsonc. Each hour the trigger
// asks the app to send the response emails that are due (PRD 6.9b), through the app's own fetch
// handler, so the job runs with the same bindings and code as any request.
// https://opennext.js.org/cloudflare/howtos/custom-worker
// Made by `opennextjs-cloudflare build`: missing before a build, plain JavaScript after it, so
// neither @ts-expect-error nor no comment works in both cases.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { default as handler } from "./.open-next/worker.js";
import { jobToken, RESPONSE_EMAILS_JOB } from "./src/lib/signed-links";

export default {
  fetch: handler.fetch,

  async scheduled(_controller, env, ctx) {
    const request = new Request(new URL("/api/jobs/response-emails", env.BETTER_AUTH_URL), {
      method: "POST",
      headers: { authorization: `Bearer ${await jobToken(env.BETTER_AUTH_SECRET, RESPONSE_EMAILS_JOB)}` },
    });
    const response: Response = await handler.fetch(request, env, ctx);
    if (!response.ok) throw new Error(`Response emails job answered ${response.status}`);
  },
} satisfies ExportedHandler<CloudflareEnv>;

// OpenNext's Durable Objects, if a cache that uses them is turned on (none yet: open-next.config.ts).
// Made by `opennextjs-cloudflare build`: missing before a build, plain JavaScript after it, so
// neither @ts-expect-error nor no comment works in both cases.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export * from "./.open-next/worker.js";
