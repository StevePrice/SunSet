// Shared by the smoke specs: reading emails from the server log, and the sign-in form.
import { readFileSync } from "node:fs";
import { expect, type Locator, type Page, type Response } from "@playwright/test";

export const deployed = Boolean(process.env.E2E_BASE_URL);
const mailPath = process.env.E2E_EMAIL_LOG ?? "e2e/emails.log";

function emailsTo(address: string): string[] {
  // start-server.mjs's mailbox writes each email as `[email] to=... subject="..."` and then its text.
  return readFileSync(mailPath, "utf8").split("[email] to=").filter((chunk) => chunk.startsWith(`${address} `));
}

/** How many emails have been logged for this address so far (pass it to emailedLink as `after`). */
export function emailCount(address: string): number {
  return emailsTo(address).length;
}

/** The subject of email number `after + 1` for this address, once it's been logged. */
export async function emailedSubject(address: string, after = 0): Promise<string> {
  let subject: string | undefined;
  await expect
    .poll(
      () => {
        const emails = emailsTo(address);
        subject = emails.length > after ? emails[after].match(/subject="([^"]*)"/)?.[1] : undefined;
        return subject;
      },
      { message: `no new email logged for ${address}` },
    )
    .toBeTruthy();
  return subject!;
}

/** The link in the latest email logged for this address, waiting for email number `after + 1` if given. */
export async function emailedLink(address: string, after = 0): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(
      () => {
        const emails = emailsTo(address);
        link = emails.length > after ? emails.at(-1)?.match(/https?:\/\/\S+/)?.[0] : undefined;
        return link;
      },
      { message: `no new email logged for ${address}` },
    )
    .toBeTruthy();
  return link!;
}

/**
 * Clicks a button that posts to Better Auth and returns the response. Sign-in and sign-up allow 3
 * requests per 10 seconds from one address, and every test signs in from 127.0.0.1, so a 429 waits
 * out the window and clicks again.
 */
export async function submitAuth(page: Page, button: Locator, path: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().includes(`/api/auth${path}`) && r.request().method() === "POST"),
      button.click(),
    ]);
    if (response.status() !== 429 || attempt >= 3) return response;
    const seconds = Number(response.headers()["x-retry-after"]) || 10;
    await page.waitForTimeout((seconds + 1) * 1000);
  }
}

/**
 * Opens a sign-in screen and waits for its script: the fields show first, and the buttons stay
 * disabled until it has loaded, so typing earlier could be lost.
 */
export async function gotoSignIn(page: Page, path = "/sign-in") {
  await page.goto(path);
  await expect(page.locator("main button[type=submit]")).toBeEnabled();
}

/** Fills in the password sign-in form (S1) and submits it. Returns the response; doesn't check it. */
export async function trySignIn(page: Page, email: string, password: string): Promise<Response> {
  await gotoSignIn(page);
  await page.getByLabel("Your email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  return submitAuth(page, page.getByRole("button", { name: "Sign in", exact: true }), "/sign-in/email");
}

export async function signIn(page: Page, email: string, password: string) {
  const response = await trySignIn(page, email, password);
  expect(response.status(), "sign-in response").toBe(200);
  await expect(page).toHaveURL(/\/journal$/);
}

/**
 * Creates an account with a password (S2), opens the confirmation link, which signs it in, and
 * gives the first name on Welcome (Create account no longer asks for it).
 */
export async function signUp(page: Page, name: string, email: string, password: string) {
  await gotoSignIn(page, "/sign-in?mode=sign-up");
  await page.getByLabel("Your email").fill(email);
  await page.getByLabel("Choose a password", { exact: true }).fill(password);
  const before = emailCount(email);
  const response = await submitAuth(page, page.getByRole("button", { name: "Create account" }), "/sign-up/email");
  expect(response.status(), "sign-up response").toBe(200);
  await expect(page.getByRole("heading", { name: "One more step" })).toBeVisible();

  await page.goto(await emailedLink(email, before));
  await expect(page).toHaveURL(/\/welcome$/);
  await page.getByLabel("First name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/journal$/);
}

/** True when the page's browser context has no session (a signed-out visit to /journal goes to /sign-in). */
export async function expectSignedOut(page: Page) {
  await page.goto("/journal");
  await expect(page).toHaveURL(/\/sign-in/);
}
