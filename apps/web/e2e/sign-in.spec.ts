// Sign In Build Spec (pictures 38–45): signing up with an email that already has an account shows
// the same "One more step" screen, but now emails the owner a sign-in link (S7) and leaves the
// password alone; a wrong password gets the plain message. Local and CI only: it reads the emails
// from the server log.
import { expect, test } from "@playwright/test";
import { deployed, emailCount, emailedLink, emailedSubject, expectSignedOut, gotoSignIn, signUp, submitAuth, trySignIn } from "./helpers";

test.skip(deployed, "Reads emails from the server log; local and CI only.");

const email = `smoke-signin-${Date.now()}@example.com`;
const password = `Smoke-${crypto.randomUUID()}`;

test("signing up again with the same email sends a sign-in link and keeps the password", async ({ browser }) => {
  const first = await browser.newContext();
  await signUp(await first.newPage(), "Sam", email, password);
  await first.close();

  const context = await browser.newContext();
  const page = await context.newPage();
  await gotoSignIn(page, "/sign-in?mode=sign-up");
  await page.getByLabel("Your email").fill(email);
  await page.getByLabel("Choose a password", { exact: true }).fill(`Other-${crypto.randomUUID()}`);
  const before = emailCount(email);
  const response = await submitAuth(page, page.getByRole("button", { name: "Create account" }), "/sign-up/email");
  expect(response.status()).toBe(200);
  // The screen doesn't say whether the email had an account.
  await expect(page.getByRole("heading", { name: "One more step" })).toBeVisible();
  expect(await emailedSubject(email, before)).toBe("You already have a Sunset Soul account");

  // Its button opens the Journal.
  await page.goto(await emailedLink(email, before));
  await expect(page).toHaveURL(/\/journal$/);
  await context.close();

  // The old password still works, and a wrong one gets the plain message.
  const fresh = await browser.newContext();
  const signIn = await fresh.newPage();
  const wrong = await trySignIn(signIn, email, "not-the-password");
  expect(wrong.status()).toBe(401);
  await expect(signIn.locator("main").getByRole("alert")).toHaveText(
    "That email and password don't match. Try again, or tap Forgot your password? to choose a new one.",
  );
  await expect(signIn.getByLabel("Your email")).toHaveValue(email);
  await expect(signIn.getByLabel("Password", { exact: true })).toHaveValue("");
  const right = await trySignIn(signIn, email, password);
  expect(right.status()).toBe(200);
  await expect(signIn).toHaveURL(/\/journal$/);
  await fresh.close();
});

test("an email link opens Check your email, and Send the link again sends one more", async ({ page }) => {
  await gotoSignIn(page);
  await page.getByLabel("Your email").fill(email);
  const before = emailCount(email);
  await submitAuth(page, page.getByRole("button", { name: "Email me a sign-in link instead" }), "/sign-in/magic-link");
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByText("The link works for 15 minutes")).toBeVisible();
  await emailedLink(email, before);

  await submitAuth(page, page.getByRole("button", { name: "Send the link again" }), "/sign-in/magic-link");
  await expect(page.getByRole("button", { name: "Sent again" })).toBeDisabled();
  await emailedLink(email, before + 1);
});

test("an expired or used link says so on Sign in", async ({ page }) => {
  await page.goto("/sign-in?link=expired");
  await expect(page.getByText("That link has expired.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Email me a new link" })).toBeVisible();
  await expectSignedOut(page);
});
