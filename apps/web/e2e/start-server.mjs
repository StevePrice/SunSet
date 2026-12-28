// Starts the built Worker locally for the smoke tests (`npm run build:worker` first), the way CI
// does: Postgres from WRANGLER_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE (or wrangler.jsonc's
// localConnectionString), dummy secrets, and sign-in emails logged instead of sent
// (NEXTJS_ENV=development), which is how the tests read their verification links.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

const logPath = process.env.E2E_SERVER_LOG ?? "e2e/server.log";
// The tests read sign-in emails from this file, so the server's output goes straight to it, written
// at once. It used to be echoed to stdout first, through the pipe Playwright opens; on 2026-11-27 the
// log stopped growing part-way through a CI run and an email test timed out (most likely the stderr
// buffer described below, not that pipe). Set E2E_SERVER_ECHO=1 to also see the output in the terminal.
writeFileSync(logPath, "");
const echo = Boolean(process.env.E2E_SERVER_ECHO);

// The tests' mailbox (E2E_MAILBOX_URL in wrangler.e2e.jsonc). Even written straight to the file,
// the Worker's output arrives in bursts: on 2026-11-28 a sign-in email reached server.log only after
// the test had stopped waiting. The app posts each email here as well, and it's written at once.
const mailPath = process.env.E2E_EMAIL_LOG ?? "e2e/emails.log";
writeFileSync(mailPath, "");
const mailbox = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    try {
      const { to, subject, text } = JSON.parse(body);
      appendFileSync(mailPath, `[email] to=${to} subject="${subject}"\n${text}\n`);
      response.writeHead(204).end();
    } catch {
      response.writeHead(400).end();
    }
  });
});
mailbox.listen(8799, "127.0.0.1");

// Never replace a developer's own .dev.vars; only write (and later remove) our own.
const testVars = [
  "NEXTJS_ENV=development",
  "BETTER_AUTH_URL=http://localhost:8787",
  "BETTER_AUTH_SECRET=ci-only-secret-ci-only-secret-ci-only-1234",
  "ANTHROPIC_API_KEY=ci-dummy-never-used",
  "",
].join("\n");
const wroteVars = !existsSync(".dev.vars");
if (wroteVars) writeFileSync(".dev.vars", testVars);
// Removes only the file written above: if a developer's own .dev.vars has come back meanwhile, it stays.
function removeVars() {
  if (wroteVars && existsSync(".dev.vars") && readFileSync(".dev.vars", "utf8") === testVars) rmSync(".dev.vars");
}

// wrangler.e2e.jsonc has no staging route (wrangler dev would present a production host to the
// app, which Better Auth rejects as an origin) and no Workers AI binding (it needs a Cloudflare login).
//
// wrangler dev runs directly, not through `opennextjs-cloudflare preview`. Preview starts wrangler
// with spawnSync and collects its stderr in a 1 MB buffer; once a run had written that much, Node
// killed the shell in between, nothing read wrangler's stderr any more, and its next write blocked.
// From then on responses stopped part-way, the browser ran out of connections, and a different smoke
// test failed on every CI run (December 2026). Preview adds only populating the incremental cache,
// which this app doesn't have (open-next.config.ts). Like preview, .env files are left to Next.
const args = ["wrangler", "dev", "-c", "wrangler.e2e.jsonc", "--port", "8787"];
// Its own process group, so stopping it stops wrangler and workerd too, not only npx.
const child = spawn("npx", args, { stdio: ["ignore", "pipe", "pipe"], detached: true, env: { ...process.env, CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false" } });
for (const stream of [child.stdout, child.stderr]) {
  stream.on("data", (chunk) => {
    appendFileSync(logPath, chunk);
    if (echo) process.stdout.write(chunk);
  });
}
function stop() {
  mailbox.close();
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
  removeVars();
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
child.on("exit", (code) => {
  removeVars();
  process.exit(code ?? 0);
});
