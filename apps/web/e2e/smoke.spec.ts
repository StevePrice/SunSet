// The smoke path: sign up, verify the email, sign in, save an entry, open the Journal, share an
// entry and open the link signed out. No AI or scoring runs: the entry is saved without a story,
// and saving only queues a score that nothing consumes here.
//
// Locally and in CI the sign-up email is read from the server log (NEXTJS_ENV=development logs
// mail instead of sending it). Against a deployment (E2E_BASE_URL) nothing can read the mailbox,
// so the tests sign in as an existing account named by E2E_USER_EMAIL and E2E_USER_PASSWORD and
// skip sign-up and verification.
import { expect, test, type BrowserContext } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { Client } from "pg";
import { deployed, emailCount, emailedLink, emailedSubject, gotoSignIn, signIn, signUp, submitAuth } from "./helpers";

const email = deployed ? (process.env.E2E_USER_EMAIL ?? "") : `smoke-${Date.now()}@example.com`;
const password = deployed ? (process.env.E2E_USER_PASSWORD ?? "") : `Smoke-${crypto.randomUUID()}`;

test.describe.configure({ mode: "serial" });

// The staging deploy runs only the tests tagged @staging (`--grep @staging`): the core path from
// sign-in to share, and the public pages. Staging keeps one test account between runs, so the
// tests that pile up data on it (personal links, shared sets, the ZIP download) run only in CI,
// where every run starts with an empty database.
const core = { tag: "@staging" };

test.beforeAll(() => {
  if (deployed && (!email || !password)) throw new Error("Set E2E_USER_EMAIL and E2E_USER_PASSWORD to run against a deployment.");
});

test("sign up and verify the email", async ({ page }) => {
  test.skip(deployed, "Can't read a real mailbox; the deployed run uses an existing account.");
  // Verifying the email signs the new account in.
  await signUp(page, "Smoke Tester", email, password);
});

// Sign-in is rate limited, so only this test signs in; the rest reuse its session cookies.
let session: Awaited<ReturnType<BrowserContext["cookies"]>> = [];

test("sign in", core, async ({ page, context }) => {
  await signIn(page, email, password);
  session = await context.cookies();
});

let entryUrl = "";

test("save an entry and see it in the Journal", core, async ({ page, context }) => {
  await context.addCookies(session);
  await page.goto("/journal/new");
  await page.locator('input[type="file"]').last().setInputFiles("e2e/fixtures/sunset.jpg");
  await page.getByRole("button", { name: "Save for now" }).click();
  await expect(page).toHaveURL(/\/journal\/(?!new$)[\w-]+$/);
  entryUrl = new URL(page.url()).pathname;

  await page.goto("/journal");
  await expect(page.locator(`a[href="${entryUrl}"]`)).toBeVisible();

  // Photos shows the count, and plain /journal opens the view used last.
  await page.goto("/journal?view=photos");
  await expect(page.getByText(/^\d+ sunsets?$/)).toBeVisible();
  await page.goto("/journal");
  await expect(page.getByRole("link", { name: "Photos", exact: true })).toHaveAttribute("aria-current", "page");
  await page.goto("/journal?view=stories");
  await expect(page.getByText(/^\d+ sunsets?$/)).toHaveCount(0);
});

test("add a story by typing, then change it with Edit", core, async ({ page, context }) => {
  await context.addCookies(session);
  await page.goto(entryUrl);
  await page.getByRole("link", { name: "Add your story" }).click();
  await expect(page).toHaveURL(/\/story$/);
  await expect(page.getByRole("heading", { name: "The story behind this moment" })).toBeVisible();
  await expect(page.getByText("Rather talk than type?")).toBeVisible();
  await page.getByLabel("Your story", { exact: true }).fill("The sky went gold over the water.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${entryUrl}$`));
  await expect(page.getByText("The sky went gold over the water.")).toBeVisible();

  // Edit: the same screen with the words and a title field; a change sticks.
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  const words = page.getByLabel("Here are your words. Change anything you like.");
  await expect(words).toHaveValue("The sky went gold over the water.");
  await expect(page.getByLabel("Title", { exact: true })).toBeVisible();
  await words.fill("The sky went gold, then pink, over the water.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${entryUrl}$`));
  await expect(page.getByText("The sky went gold, then pink, over the water.")).toBeVisible();
});

test("name who's in a sunset, then find it under With people and Sunsets with (Phase 4f-2)", core, async ({ page, context }) => {
  await context.addCookies(session);
  // The test photo has no people, so the card opens from Edit ("Add who's in it").
  await page.goto(`${entryUrl}/edit`);
  await page.getByRole("button", { name: "Add who's in it" }).click();
  await expect(page.getByRole("heading", { name: "Who's in this one?" })).toBeVisible();
  await page.getByLabel("Add a name").fill("Smoke Friend");
  await page.getByRole("button", { name: "Add this name" }).click();
  await expect(page.getByRole("button", { name: "Smoke Friend" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${entryUrl}$`));

  // Entry Detail: "With" and the name, which opens Sunsets with [Name].
  await expect(page.getByText("With", { exact: true })).toBeVisible();
  // A click that lands before the page is ready can be dropped on a slow CI runner; tap again.
  await expect(async () => {
    const heading = page.getByRole("heading", { name: "Sunsets with Smoke Friend" });
    if (!(await heading.isVisible())) await page.getByRole("link", { name: "Smoke Friend" }).click({ timeout: 5000 });
    await expect(heading).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 30_000 });
  await expect(page.locator(`a[href="${entryUrl}"]`)).toBeVisible();

  // The Journal filter: With people shows it with the name chip; Pure sky doesn't.
  await page.goto("/journal?view=stories&show=people");
  await expect(page.getByRole("link", { name: "With people" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(`a[href="${entryUrl}"]`)).toContainText("With Smoke Friend");
  await expect(page.getByRole("link", { name: /^Smoke Friend\s*\d+$/ })).toBeVisible();
  await page.goto("/journal?view=stories&show=pure");
  await expect(page.getByRole("link", { name: "Pure sky" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(`a[href="${entryUrl}"]`)).toHaveCount(0);
  // Back to All, so later tests (and the next visit) see everything.
  await page.goto("/journal?view=stories&show=all");
  await expect(page.locator(`a[href="${entryUrl}"]`)).toBeVisible();
});

test("share in one tap, open the link signed out, then stop sharing from From your friends", core, async ({ page, context, browser }) => {
  await context.addCookies(session);
  // Test browsers have no share menu: stand in for it and keep what the page shared. With
  // `cancelNext`, it's closed without sharing, as the phone's menu reports it.
  await page.addInitScript(() => {
    const w = window as unknown as { shared?: ShareData; cancelNext?: boolean };
    navigator.share = async (data?: ShareData) => {
      if (w.cancelNext) {
        w.cancelNext = false;
        throw new DOMException("Share canceled", "AbortError");
      }
      w.shared = data;
    };
  });
  await page.goto(entryUrl);
  await expect(page.getByRole("link", { name: /See what friends sent/ })).toContainText("Not shared yet");
  // The sunset has a name on it (the test above), so Share asks who it's for first (4f-3).
  // Share and Post each say what they do (#97, M5).
  await expect(page.getByText("Send a private link by text or email. Only people with the link can see it.")).toBeVisible();
  await page.getByRole("link", { name: "Share with family and friends" }).click();
  await expect(page.getByRole("heading", { name: "Before you share" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Smoke Friend/ })).toBeChecked();
  await page.getByRole("radio", { name: /Someone else/ }).check();
  // Closing the share menu without sharing stays on Before you share (#96).
  await page.evaluate(() => ((window as unknown as { cancelNext?: boolean }).cancelNext = true));
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByRole("button", { name: "Share", exact: true })).toBeEnabled();
  await expect(page.getByRole("heading", { name: "Before you share" })).toBeVisible();
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const shared = await page.waitForFunction(() => (window as unknown as { shared?: ShareData }).shared);
  const sent = (await shared.jsonValue())!;
  const link = sent.url!;
  expect(link).toMatch(/\/s\/[\w-]+$/);
  // Only the link and a short message, no picture (PRD 6.6, December 26, 2026).
  expect(sent.files).toBeUndefined();
  expect(sent.text).toMatch(/^I wanted to share this with you\. Tap to (read the story and )?respond:$/);
  // After the first share: "Want an email when someone responds?" (PRD 6.9b, K7). A new account is
  // always asked; the staging account answered on an earlier run.
  const question = page.getByRole("dialog", { name: "Want an email when someone responds?" });
  const asked = deployed ? await question.waitFor({ timeout: 5000 }).then(() => true, () => false) : true;
  if (asked) {
    await expect(question).toBeVisible();
    await question.getByRole("button", { name: "Yes, please" }).click();
    await expect(question).toHaveCount(0);
  }
  // …on top of "Your sunset is on its way" (#96, M4), never "sent" or "delivered".
  await expect(page).toHaveURL(new RegExp(`${entryUrl}/on-its-way$`));
  await expect(page.getByRole("heading", { level: 1, name: /^Your (sunset|sunrise) is on its way$/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Share with someone else" })).toHaveAttribute("href", `${entryUrl}/share`);
  await page.getByRole("link", { name: /^Back to your (sunset|sunrise)$/ }).click();
  await expect(page).toHaveURL(new RegExp(`${entryUrl}$`));
  await expect(page.getByRole("link", { name: /See what friends sent/ })).toContainText("No reactions yet");

  // A fresh browser context has no session: this is what a friend sees.
  const friend = await browser.newContext();
  const friendPage = await friend.newPage();
  const path = new URL(link).pathname;
  const response = await friendPage.goto(path);
  expect(response?.status()).toBe(200);
  await expect(friendPage.getByRole("main")).toBeVisible();

  // The friend reacts and writes first, and gives their name just above Send (PRD 6.9a, December 5,
  // 2026): nothing is locked, and there's no Continue button. The owner sees both on From your friends.
  await expect(friendPage.getByLabel("Your first name")).toBeVisible();
  await expect(friendPage.getByRole("button", { name: "Continue" })).toHaveCount(0);
  // The four reactions, the same everywhere family and friends react (#99, M9).
  const reactionButtons = friendPage.getByRole("region", { name: /^Tap to let/ }).getByRole("button");
  await expect(reactionButtons).toHaveText([/👍\s*Great shot!/, /❤️\s*Love this!/, /👏\s*Wow!/, /🤗\s*Sending hugs/]);
  await friendPage.getByRole("button", { name: /Sending hugs/ }).click();
  await expect(friendPage.getByRole("button", { name: /Sending hugs/ })).toHaveAttribute("aria-pressed", "true");
  // Add to the story (4f-4, one reply box since November 28): typed, sent by the one Send button.
  await expect(friendPage.getByRole("heading", { name: "Add to the story" })).toBeVisible();
  const reply = friendPage.getByRole("textbox", { name: /^Write back to/ });
  await reply.fill("You sent me a photo from that same trip.");
  // Send with no name: a gentle note, and the hug and the words stay as they were.
  await friendPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(friendPage.getByText(/^Add your first name so .+ it's from you\.$/)).toBeVisible();
  await expect(friendPage.getByRole("button", { name: /Sending hugs/ })).toHaveAttribute("aria-pressed", "true");
  await expect(reply).toHaveValue("You sent me a photo from that same trip.");
  await friendPage.getByLabel("Your first name").fill("Maria");
  await friendPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(friendPage.getByRole("status")).toContainText("will see your reaction and what you added to the story");
  // The name is remembered on this device: next time, "Sending as Maria · Not you?" instead of the box.
  await friendPage.reload();
  await expect(friendPage.getByRole("button", { name: /Sending hugs/ })).toHaveAttribute("aria-pressed", "true");
  await friendPage.getByRole("button", { name: "Change" }).click();
  await expect(friendPage.getByText(/^Sending as Maria/)).toBeVisible();
  await expect(friendPage.getByLabel("Your first name")).toHaveCount(0);
  await friendPage.getByRole("button", { name: "Not you?" }).click();
  await expect(friendPage.getByLabel("Your first name")).toBeVisible();

  // "Start your own sunset Journal" goes through /join (counted, Phase 7a) to sign-up.
  await expect(friendPage.getByText("Keep your sunsets and the stories behind them.")).toBeVisible();
  await friendPage.getByRole("link", { name: "Start your own sunset Journal" }).click();
  await expect(friendPage).toHaveURL(/\/sign-in\?mode=sign-up$/);

  // Knowing when someone responds (PRD 6.9b, K6): a card at the top of the Journal and a tag on the
  // sunset. See it goes straight to From your friends, and then both are gone.
  await page.goto("/journal?view=stories");
  const card = page.getByRole("list", { name: "New from friends" }).getByRole("listitem").filter({ hasText: "Maria sent you hugs" });
  await expect(card).toBeVisible();
  await expect(page.locator(`a[href="${entryUrl}"]`).getByText("New reaction")).toBeVisible();
  await card.getByRole("link", { name: "See it" }).click();
  await expect(page).toHaveURL(new RegExp(`${entryUrl}/afterglow\\?from=notice$`));
  await page.goto("/journal?view=stories");
  await expect(page.locator(`a[href="${entryUrl}"]`)).toBeVisible();
  await expect(page.locator(`a[href="${entryUrl}"]`).getByText("New reaction")).toHaveCount(0);
  await expect(page.getByText("Maria sent you hugs")).toHaveCount(0);

  // From your friends has Share again and the link settings; Stop sharing kills the link.
  await page.goto(entryUrl);
  await expect(page.getByRole("link", { name: /See what friends sent/ })).toContainText("Shared · 1 reaction · 1 added to the story");
  // What Maria added shows on Entry Detail too, for the owner only.
  await expect(page.getByRole("heading", { name: "Maria added to the story" })).toBeVisible();
  await page.getByRole("link", { name: /See what friends sent/ }).click();
  await expect(page.getByRole("list", { name: "Reactions and notes" }).getByText("Maria", { exact: true })).toBeVisible();
  await expect(page.getByText("“You sent me a photo from that same trip.”")).toBeVisible();
  await expect(page.getByText("Written · Private to you")).toBeVisible();
  await page.getByRole("button", { name: "Remove what Maria added" }).click();
  await page.getByRole("dialog", { name: "Remove what Maria added?" }).getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("heading", { name: "Maria added to the story" })).toHaveCount(0);
  await expect(page.getByRole("term").filter({ hasText: "Sending hugs" })).toBeVisible();
  // A link to Before you share, since this sunset has a name on it (4f-3).
  await expect(page.getByRole("link", { name: "Share again" })).toHaveAttribute("href", `${entryUrl}/share`);
  await expect(page.getByRole("heading", { name: "Link settings" })).toBeVisible();
  // Stop sharing asks first, in a sheet (#94); Keep sharing leaves the link alone.
  await page.getByRole("button", { name: "Stop sharing", exact: true }).click();
  const stopSheet = page.getByRole("dialog", { name: "Stop sharing?" });
  await expect(stopSheet).toContainText("The link will stop working, for good.");
  await stopSheet.getByRole("button", { name: "Keep sharing" }).click();
  await expect(stopSheet).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Link settings" })).toBeVisible();
  await page.getByRole("button", { name: "Stop sharing", exact: true }).click();
  await stopSheet.getByRole("button", { name: "Stop sharing" }).click();
  await expect(page.getByText(/^Not shared/)).toBeVisible();
  expect((await friendPage.goto(path))?.status()).toBe(404);
  await friend.close();
});

test("a personal link greets the person in the photo, who taps Great shot! without giving a name (Phase 4f-3)", async ({ page, context, browser }) => {
  await context.addCookies(session);
  await page.addInitScript(() => {
    const w = window as unknown as { shared?: ShareData };
    navigator.share = async (data?: ShareData) => {
      w.shared = data;
    };
    navigator.canShare = () => false;
  });
  await page.goto(`${entryUrl}/share`);
  await expect(page.getByRole("radio", { name: /Smoke Friend/ })).toBeChecked();
  await expect(page.getByText("“Smoke Friend, you're in")).toBeVisible();
  // No spoken story, so no "Share my story".
  await expect(page.getByText("Share my story")).toHaveCount(0);
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const shared = await page.waitForFunction(() => (window as unknown as { shared?: ShareData }).shared);
  const link = (await shared.jsonValue())!.url!;
  expect(link).toMatch(/\/s\/[\w-]+\?r=[\w]+$/);

  const friend = await browser.newContext();
  const friendPage = await friend.newPage();
  const url = new URL(link);
  await friendPage.goto(url.pathname + url.search);
  // The greeting at the top (the footer says it again, Phase 4g).
  await expect(friendPage.getByRole("paragraph").filter({ hasText: /^Smoke Friend, you're in .+ sunset$/ })).toBeVisible();
  // I was there! is retired with Wish I was there (#99): the same four as everyone.
  await expect(friendPage.getByRole("button", { name: /I was there/ })).toHaveCount(0);
  await friendPage.getByRole("button", { name: /Great shot!/ }).click();
  await expect(friendPage.getByRole("button", { name: /Great shot!/ })).toHaveAttribute("aria-pressed", "true");
  await expect(friendPage.getByLabel(/first name/)).toHaveCount(0);

  // Send Louise a sunset (Phase 4g, Build Spec 2.1 and 2.2): the card is on the page before the
  // friend sends anything; choosing a photo opens the send screen with it, keeping ?r=.
  const sendCard = friendPage.getByRole("region", { name: /^Send .+ a sunset$/ });
  await expect(sendCard.getByText("No account needed. Only")).toBeVisible();
  const chooser = friendPage.waitForEvent("filechooser");
  await sendCard.getByRole("button", { name: "Choose a sunset photo" }).click();
  await (await chooser).setFiles("e2e/fixtures/sunset.jpg");
  await expect(friendPage).toHaveURL(new RegExp(`${url.pathname}/send\\?r=`));
  await expect(friendPage.getByRole("heading", { level: 1, name: /^Send .+ a sunset$/ })).toBeVisible();
  await expect(friendPage.getByRole("img", { name: "Your sunset" })).toBeVisible();
  await expect(friendPage.getByText(/^Sending as Smoke Friend\. Only .+ will see it\.$/)).toBeVisible();
  await expect(friendPage.getByText("We remove the photo's exact location before it's sent.")).toBeVisible();
  const story = friendPage.getByRole("textbox", { name: "The story behind it" });
  await story.fill("From the pier, after work.");
  // The safety check needs the AI, which doesn't run here: the send fails, and the photo and the
  // story stay on the page. Nothing is stored.
  const submitted = friendPage.waitForResponse((r) => r.url().endsWith("/send/submit"));
  await friendPage.getByRole("button", { name: /^Send to / }).click();
  // 503: the photo was re-encoded, then the check couldn't run.
  expect((await submitted).status()).toBe(503);
  await expect(friendPage.getByRole("main").getByRole("alert")).toHaveText("Couldn't send. Try again.");
  await expect(story).toHaveValue("From the pier, after work.");
  await expect(friendPage.getByRole("img", { name: "Your sunset" })).toBeVisible();
  await friend.close();
  const database = process.env.WRANGLER_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE;
  if (database) {
    const client = new Client({ connectionString: database });
    await client.connect();
    const { rows } = await client.query("select count(*)::int as n from sent_backs where share_id = $1", [url.pathname.split("/")[2]]);
    await client.end();
    expect(rows[0].n).toBe(0);
  }

  // The owner sees Great shot! from Smoke Friend.
  await page.goto(`${entryUrl}/afterglow`);
  await expect(page.getByRole("listitem").filter({ hasText: "Smoke Friend" }).getByText("Great shot!")).toBeVisible();

  // Receiving a sunset sent back (Phase 4g, Build Spec 2.8–2.10). The safety check needs the AI,
  // so the sunset is put in the database directly, as if it had passed.
  if (!database) return;
  const sentId = `smoke${Date.now()}`;
  const db = new Client({ connectionString: database });
  await db.connect();
  try {
    await db.query("insert into reaction_visitors (id, name) values ($1, 'Smoke Sender')", [sentId]);
    const inserted = await db.query(
      `insert into sent_backs (id, owner_user_id, share_id, entry_id, visitor_id, name, photo_r2_key, photo_width, photo_height, story_text, sent_at)
       select $1, user_id, id, entry_id, $1, 'Smoke Sender', 'entries/none/display.jpg', 800, 600, 'From the pier, after work.', now() from shares where id = $2`,
      [sentId, url.pathname.split("/")[2]],
    );
    expect(inserted.rowCount).toBe(1);
  } finally {
    await db.end();
  }
  // A card at the top of the Journal; See it goes to From your friends.
  await page.goto("/journal?view=stories");
  const sentCard = page.getByRole("list", { name: "New from friends" }).getByRole("listitem").filter({ hasText: "Smoke Sender sent you a sunset" });
  await expect(sentCard).toBeVisible();
  await sentCard.getByRole("link", { name: "See it" }).click();
  await expect(page).toHaveURL(new RegExp(`${entryUrl}/afterglow#sent-${sentId}$`));
  const sentBack = page.getByRole("region", { name: "Smoke Sender sent one back" });
  await expect(sentBack.getByText("From the pier, after work.")).toBeVisible();
  await expect(sentBack.getByText(/· Private to you$/)).toBeVisible();
  // The owner's reactions: peach with a check, and they stay.
  await sentBack.getByRole("button", { name: /Love this!/ }).click();
  await expect(sentBack.getByRole("button", { name: /Love this!/ })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("region", { name: "Smoke Sender sent one back" }).getByRole("button", { name: /Love this!/ })).toHaveAttribute("aria-pressed", "true");
  // Opened, so the card is gone.
  await page.goto("/journal?view=stories");
  await expect(page.getByText("Smoke Sender sent you a sunset")).toHaveCount(0);
  // Sent to you, from the You screen; then Delete.
  await page.goto("/account");
  await page.getByRole("link", { name: /Sent to you/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sent to you" })).toBeVisible();
  const row = page.getByRole("list", { name: "Sunsets sent to you" }).getByRole("link").filter({ hasText: "Smoke Sender" });
  await expect(row).toContainText("From the pier, after work.");
  await row.click();
  await expect(page.getByRole("heading", { level: 1, name: "Smoke Sender sent one back" })).toBeVisible();
  await page.getByRole("button", { name: "Delete Smoke Sender's sunset" }).click();
  await page.getByRole("dialog", { name: "Delete Smoke Sender's sunset?" }).getByRole("button", { name: "Delete sunset" }).click();
  await expect(page).toHaveURL(/\/account\/sent-to-you$/);
  await expect(page.getByText("When friends send you a sunset, it shows up here.")).toBeVisible();
});

test("the person in the photo starts a Journal from their link and finds the sunset in it (Phase 4g, Claim your sunsets)", async ({ page, context, browser }) => {
  await context.addCookies(session);
  // The personal link made in the test above (sharing again for the same name gives the same link).
  await page.addInitScript(() => {
    const w = window as unknown as { shared?: ShareData };
    navigator.share = async (data?: ShareData) => {
      w.shared = data;
    };
    navigator.canShare = () => false;
  });
  await page.goto(`${entryUrl}/share`);
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const shared = await page.waitForFunction(() => (window as unknown as { shared?: ShareData }).shared);
  const link = new URL((await shared.jsonValue())!.url!);

  const friend = await browser.newContext();
  const friendPage = await friend.newPage();
  await friendPage.goto(link.pathname + link.search);
  await expect(friendPage.getByRole("heading", { name: /^Smoke Friend, you're in .+ sunset$/ })).toBeVisible();
  await expect(friendPage.getByText("Start your own sunset Journal and it'll be waiting for you.")).toBeVisible();
  await friendPage.getByRole("link", { name: "Start your own sunset Journal" }).click();
  await expect(friendPage).toHaveURL(/\/sign-in\?mode=sign-up$/);

  // Sign up; the confirmation link opens Welcome with the name from the link filled in.
  const friendEmail = `smoke-friend-${Date.now()}@example.com`;
  await gotoSignIn(friendPage, "/sign-in?mode=sign-up");
  await friendPage.getByLabel("Your email").fill(friendEmail);
  await friendPage.getByLabel("Choose a password", { exact: true }).fill(`Smoke-${crypto.randomUUID()}`);
  const before = emailCount(friendEmail);
  const response = await submitAuth(friendPage, friendPage.getByRole("button", { name: "Create account" }), "/sign-up/email");
  expect(response.status(), "sign-up response").toBe(200);
  await friendPage.goto(await emailedLink(friendEmail, before));
  await expect(friendPage).toHaveURL(/\/welcome$/);
  await expect(friendPage.getByText("A sunset from Smoke Tester is coming with you.")).toBeVisible();
  await expect(friendPage.getByLabel("First name")).toHaveValue("Smoke Friend");
  const ownerEmails = emailCount(email);
  await friendPage.getByRole("button", { name: "Continue" }).click();

  // One sunset: no check screen, straight to Arrival, then the Journal.
  await expect(friendPage.getByRole("heading", { name: "Your sunset with Smoke Tester is in your Journal" })).toBeVisible();
  await friendPage.getByRole("link", { name: "See your Journal" }).click();
  await expect(friendPage).toHaveURL(/\/journal$/);
  await expect(friendPage.getByText("Shared by Smoke Tester")).toBeVisible();
  await friendPage.getByText("Shared by Smoke Tester").click();
  await expect(friendPage.getByRole("heading", { name: "Smoke Tester's story" })).toBeVisible();
  await expect(friendPage.getByRole("link", { name: "Add your own story" })).toBeVisible();
  await expect(friendPage.getByRole("button", { name: "Delete from my Journal" })).toBeVisible();
  await expect(friendPage.getByText("Score details")).toHaveCount(0);

  // Later links (Phase 4g, decision 2): a new normal link from the same owner, opened signed in,
  // offers Add to my Journal, and copies nothing until it's tapped.
  await page.goto("/journal/new");
  await page.locator('input[type="file"]').last().setInputFiles("e2e/fixtures/sunset.jpg");
  await page.getByRole("button", { name: "Save for now" }).click();
  await expect(page).toHaveURL(/\/journal\/(?!new$)[\w-]+$/);
  await page.evaluate(() => delete (window as unknown as { shared?: ShareData }).shared);
  await page.getByRole("button", { name: "Share with family and friends" }).click();
  const second = await page.waitForFunction(() => (window as unknown as { shared?: ShareData }).shared);
  const secondPath = new URL((await second.jsonValue())!.url!).pathname;
  await friendPage.goto(secondPath);
  const keep = friendPage.locator("main footer");
  await expect(keep.getByRole("heading", { name: "Keep it in your Journal" })).toBeVisible();
  await keep.getByRole("button", { name: "Add to my Journal" }).click();
  // Adding refreshes the page; what replaces the button says where it is (never "Start your own").
  await expect(keep.getByRole("status")).toContainText("It's in your Journal.");
  await keep.getByRole("link", { name: "See it" }).click();
  await expect(friendPage.getByText("Shared by Smoke Tester")).toBeVisible();
  await friendPage.goto(secondPath);
  await expect(keep.getByRole("status")).toContainText("It's in your Journal.");
  await expect(friendPage.getByRole("button", { name: "Add to my Journal" })).toHaveCount(0);
  await expect(friendPage.getByRole("link", { name: "Start your own sunset Journal" })).toHaveCount(0);
  await friend.close();

  // Louise is told (Build Spec 2.8, 1.5): a card in her Journal, "saved it", and one email.
  expect(await emailedSubject(email, ownerEmails)).toBe("Smoke Friend started a Journal with your sunsets");
  await page.goto("/journal?view=stories");
  const card = page.getByRole("list", { name: "New from friends" }).locator("li", { hasText: "Smoke Friend started a Journal with your sunset." });
  await expect(card).toBeVisible();
  await expect(card.getByRole("link", { name: "Sunsets with Smoke Friend" })).toBeVisible();
  await expect(page.locator(`a[href="${entryUrl}"]`)).toContainText("Smoke Friend saved it");
  await card.getByRole("button", { name: /^Close: / }).click();
  await expect(card).toHaveCount(0);

  // Back on the link, it's claimed: the footer is the usual one.
  const later = await browser.newContext();
  const laterPage = await later.newPage();
  await laterPage.goto(link.pathname + link.search);
  await expect(laterPage.getByText("Keep your sunsets and the stories behind them.")).toBeVisible();
  await later.close();
});

test("send someone all your sunsets together as one link, and they reply once for the set (Phase 4f-5)", async ({ page, context, browser }) => {
  await context.addCookies(session);
  await page.addInitScript(() => {
    const w = window as unknown as { shared?: ShareData };
    navigator.share = async (data?: ShareData) => {
      w.shared = data;
    };
    navigator.canShare = () => false;
  });
  await page.goto(`/journal/people/${encodeURIComponent("Smoke Friend")}`);
  await expect(async () => {
    const heading = page.getByRole("heading", { name: "Share with Smoke Friend" });
    if (!(await heading.isVisible())) await page.getByRole("link", { name: /^Send Smoke Friend (all )?your sunsets? together$/ }).click({ timeout: 5000 });
    await expect(heading).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 30_000 });

  // Review: everything checked to start; with nothing checked there's nothing to share.
  const row = page.getByRole("list", { name: "Sunsets to send" }).getByRole("listitem").filter({ has: page.locator(`img[src*="${entryUrl.split("/").pop()}"]`) });
  const box = row.getByRole("checkbox");
  await expect(box).toBeChecked();
  await expect(page.getByRole("switch")).toHaveCount(0);
  await box.uncheck();
  const total = await page.getByRole("list", { name: "Sunsets to send" }).getByRole("checkbox").count();
  await expect(page.getByText(`${total - 1} of ${total} selected`)).toBeVisible();
  await box.check();
  await page.getByRole("button", { name: /^Share \d+ sunsets?$/ }).click();
  const shared = await page.waitForFunction(() => (window as unknown as { shared?: ShareData }).shared);
  const data = (await shared.jsonValue())!;
  expect(data.url).toMatch(/\/s\/set\/[0-9A-Za-z]{22}$/);
  expect(data.text).toMatch(/^Smoke Friend, .+ shared \d+ sunsets? with you$/);
  await expect(page.getByRole("heading", { name: "Shared with Smoke Friend" })).toBeVisible();

  // The friend: greeted by name, the sunsets in a list, one reply for the set, no name asked.
  const friend = await browser.newContext();
  const friendPage = await friend.newPage();
  const path = new URL(data.url!).pathname;
  expect((await friendPage.goto(path))?.status()).toBe(200);
  await expect(friendPage.getByText(/^Smoke Friend, .+ shared \d+ sunsets? with you$/)).toBeVisible();
  await expect(friendPage.getByRole("heading", { name: "Our sunsets together" })).toBeVisible();
  await expect(friendPage.getByText("One reply for the whole set. Choose one or more.")).toBeVisible();
  await expect(friendPage.getByRole("heading", { name: "Add to the story" })).toHaveCount(0);
  const photo = friendPage.getByRole("list", { name: "The sunsets" }).locator("img").first();
  await expect(photo).toBeVisible();
  expect((await friendPage.request.get(new URL((await photo.getAttribute("src"))!, data.url!).pathname)).status()).toBe(200);
  await friendPage.getByRole("button", { name: /Great shot!/ }).click();
  await expect(friendPage.getByRole("button", { name: /Great shot!/ })).toHaveAttribute("aria-pressed", "true");
  await expect(friendPage.getByLabel(/first name/)).toHaveCount(0);
  // Staging keeps the smoke account between runs, and replies outlive Stop sharing, so each run
  // writes its own note and looks only at its own reply.
  const note = `Best summer ever ${Date.now()}`;
  await friendPage.getByRole("textbox", { name: /^Write back to/ }).fill(note);
  await friendPage.getByRole("button", { name: "Send", exact: true }).click();
  await expect(friendPage.getByRole("status")).toContainText("will see your reaction and note");

  // The owner sees the reply on Sunsets with [Name], then stops sharing: the link is gone.
  await page.reload();
  const replies = page.getByRole("region", { name: "Replies to your sunsets together" });
  const reply = replies.getByRole("listitem").filter({ hasText: note });
  await expect(reply.getByText("Great shot!")).toBeVisible();
  await expect(reply.getByText(`“${note}”`)).toBeVisible();
  await page.getByRole("button", { name: "Stop sharing", exact: true }).click();
  await page.getByRole("dialog", { name: "Stop sharing?" }).getByRole("button", { name: "Stop sharing" }).click();
  await expect(page.getByRole("heading", { name: "Shared with Smoke Friend" })).toHaveCount(0);
  // The reply stays with the owner.
  await expect(replies.getByText(`“${note}”`)).toBeVisible();
  expect((await friendPage.goto(path))?.status()).toBe(404);
  await friend.close();
});

test("the homepage shows what Sunset Soul is, Start your own Journal opens sign-up, and signed-in people go to their Journal", core, async ({ page, context }) => {
  await page.goto("/?utm_source=smoke&utm_campaign=smoke-test");
  await expect(page.getByRole("heading", { level: 1, name: "Keep your sunsets and the stories behind them." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Three simple steps. A memory to keep." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Feedback" })).toBeVisible();
  // The visit sets the campaign cookie for a day (sent with home_signup_tapped and signed_up).
  await expect.poll(async () => (await context.cookies()).some((c) => c.name === "ss_utm")).toBe(true);
  await page.getByRole("link", { name: "Start your own Journal" }).first().click();
  await expect(page).toHaveURL(/\/sign-in\?mode=sign-up$/);
  expect((await context.cookies()).find((c) => c.name === "ss_ref")?.value).toBe("home");

  await context.addCookies(session);
  await page.goto("/");
  await expect(page).toHaveURL(/\/journal$/);
});

test("the web app manifest is public, so phones can install it (Phase 7a)", core, async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.status()).toBe(200);
  const manifest = (await response.json()) as { name: string; display: string; icons: { sizes: string; purpose: string; src: string }[] };
  expect(manifest).toMatchObject({ name: "Sunset Soul", display: "standalone" });
  expect(manifest.icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "192x192 maskable", "512x512 maskable"]);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);
});

test("the privacy policy and terms are public and linked from every page (Phase 7a)", core, async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Terms" })).toBeVisible();
});

test("only the public pages are open to search, and AI crawlers are kept off Share Pages", core, async ({ request }) => {
  const robotsMeta = async (path: string) => {
    const html = await (await request.get(path, { maxRedirects: 0 })).text();
    return html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? null;
  };
  // Public pages are listed; everything else is hidden by default (the root layout).
  for (const path of ["/", "/faq", "/privacy", "/terms"]) expect(await robotsMeta(path), path).toBe("index, follow");
  expect(await robotsMeta("/sign-in")).toBe("noindex, nofollow");
  // Share Pages say so in a header as well, for every response under /s/, even a missing one.
  const share = await request.get("/s/not-a-real-link", { maxRedirects: 0 });
  expect(share.headers()["x-robots-tag"]).toBe("noindex, nofollow");

  const robots = await (await request.get("/robots.txt")).text();
  const groups = robots.split(/\n\s*\n/);
  const everyone = groups.find((g) => /^User-Agent: \*$/im.test(g))!;
  const ai = groups.find((g) => /^User-Agent: GPTBot$/im.test(g))!;
  expect(everyone).toMatch(/^Disallow: \/journal$/m);
  expect(everyone).not.toMatch(/^Disallow: \/s\/$/m);
  expect(ai).toMatch(/^User-Agent: ClaudeBot$/im);
  expect(ai).toMatch(/^Disallow: \/s\/$/m);
  expect(robots).toMatch(/^Sitemap: https:\/\/www\.sunsetsoulstories\.com\/sitemap\.xml$/m);

  // The sitemap lists the public pages, and never a Share Page.
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(urls.sort()).toEqual(["/", "/faq", "/privacy", "/terms"]);
});

test("the FAQ starts with About Sunset Soul, answers every question on the page, and is linked from the homepage and Sign in", core, async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Read the FAQ" }).click();
  await expect(page).toHaveURL(/\/faq\?from=home_closing$/);
  await expect(page.getByRole("heading", { level: 1, name: "About Sunset Soul" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Louise and Steve sitting on a rocky overlook/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Questions about Sunset Soul" })).toBeVisible();
  // Answers are in the page from the start, open, with an anchor for each question.
  await expect(page.locator("#do-i-need-to-download-an-app")).toContainText("Sunset Soul works in the web browser");
  // Jump to, and "Who created Sunset Soul?" back up to the story.
  const back = page.getByRole("link", { name: "Back to questions" });
  await expect(back).toHaveCount(0);
  await page.getByRole("navigation", { name: "Jump to" }).getByRole("link", { name: "Privacy and safety" }).click();
  await expect(page).toHaveURL(/#privacy$/);
  // Down in the answers, the top bar stays in view and Back to questions goes up to Jump to (#98).
  await expect(page.getByRole("link", { name: "Sunset Soul, the home page" })).toBeInViewport();
  await expect(page.getByRole("heading", { level: 2, name: "Privacy and safety" })).toBeInViewport();
  await back.click();
  await expect(page).toHaveURL(/#questions$/);
  await expect(page.getByRole("navigation", { name: "Jump to" })).toBeInViewport();
  await expect(back).toHaveCount(0);
  await page.getByRole("navigation", { name: "Jump to" }).getByRole("link", { name: "Privacy and safety" }).click();
  await expect(page).toHaveURL(/#privacy$/);
  await page.locator("#who-created-sunset-soul").getByRole("link", { name: "About Sunset Soul" }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.getByRole("link", { name: "Start your own Journal" })).toHaveAttribute("href", "/join?from=faq");
  // Structured data for search engines and AI tools: every question, as shown.
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(data["@type"]).toBe("FAQPage");
  expect(data.mainEntity.map((q: { name: string }) => q.name)).toContain("Does Sunset Soul use AI?");
  // The footer's FAQ and About, and the logo back to the homepage.
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "About" })).toHaveAttribute("href", "/faq#about");
  await page.getByRole("link", { name: "Sunset Soul, the home page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Keep your sunsets and the stories behind them." })).toBeVisible();

  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Read the FAQ" }).click();
  await expect(page).toHaveURL(/\/faq\?from=sign_in$/);
});

test("signed in, the You screen opens the homepage and the FAQ, with Your Journal to get back", core, async ({ page, context }) => {
  await context.addCookies(session);
  await page.goto("/account");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Home page" })).toBeVisible();
  await page.getByRole("link", { name: /About Sunset Soul/ }).click();
  await expect(page).toHaveURL(/\/\?from=app$/);
  await expect(page.getByRole("link", { name: "Your Journal", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to your Journal" })).toHaveCount(2);
  await expect(page.getByText("Free during beta. Nothing to download.")).toHaveCount(0);

  await page.goto("/account");
  await page.getByRole("link", { name: /Questions and help/ }).click();
  await expect(page).toHaveURL(/\/faq\?from=you_screen$/);
  await page.getByRole("link", { name: "Your Journal", exact: true }).click();
  await expect(page).toHaveURL(/\/journal$/);
});

test("an error report from the browser is accepted (Phase 7a)", core, async ({ request }) => {
  const response = await request.post("/api/client-errors", { data: { message: "smoke test", path: "/smoke" } });
  expect(response.status()).toBe(204);
});

test("download your sunsets as a ZIP (Phase 7a)", async ({ context }) => {
  await context.addCookies(session);
  const response = await context.request.get("/api/export");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/zip");
  const files = unzipSync(new Uint8Array(await response.body()));
  expect(Object.keys(files)).toContain("sunset-soul/README.txt");
  const journal = JSON.parse(strFromU8(files["sunset-soul/journal.json"])) as { sunsets: { photo: string | null }[] };
  expect(journal.sunsets.length).toBeGreaterThan(0);
  // Every listed photo is in the ZIP, as a JPEG.
  for (const { photo } of journal.sunsets.filter((s) => s.photo)) {
    expect([...files[`sunset-soul/${photo}`].slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
  }
});

// Leaves a shared account's Journal as it was (matters on staging, where the account is reused).
// Explore (PRD 6.14). Nothing scores photos here and no AI runs, so the test stands in for them:
// after the first try ("still checking"), it marks the photo as scored and safe, and the child
// check as done, straight in the database. Not on staging, where Explore is admins-only for now.
test("post a sunset to Explore, see it there, react from the list, then remove it (PRD 6.14, #99)", async ({ page, context, browser }) => {
  const database = process.env.WRANGLER_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE;
  test.skip(deployed || !database, "Needs the local database to stand in for the scorer.");
  await context.addCookies(session);
  const entryId = entryUrl.split("/").pop()!;

  await page.goto("/journal");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Explore" })).toBeVisible();

  await page.goto(entryUrl);
  await expect(page.getByText("Everyone on Sunset Soul can see it in Explore.")).toBeVisible();
  await page.getByRole("link", { name: "Post to Explore" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Before you post" })).toBeVisible();
  // Nothing is chosen to start, so Post waits for the choice.
  const postButton = page.getByRole("button", { name: "Post", exact: true });
  await expect(postButton).toBeDisabled();
  await page.getByLabel(/Yes, include my story/).check();
  await expect(page.getByText("The sky went gold, then pink, over the water.")).toBeVisible();
  await postButton.click();
  await expect(page.getByText("We're still checking this photo. Try again in a minute.")).toBeVisible();

  const client = new Client({ connectionString: database });
  await client.connect();
  try {
    const scored = await client.query(`update entry_scores set status = 'done', details = '{"scene":{"content_flag":"none"}}' where entry_id = $1`, [entryId]);
    expect(scored.rowCount).toBeGreaterThan(0);
    await client.query(`update entries set child_check = 'none' where id = $1`, [entryId]);
  } finally {
    await client.end();
  }

  // The photo has a name on it (Smoke Friend), so there's one more check, unchecked to start.
  await postButton.click();
  await expect(page.getByRole("heading", { level: 1, name: "There are people in this photo" })).toBeVisible();
  await expect(postButton).toBeDisabled();
  await page.getByLabel(/There are no children in this photo/).check();
  await postButton.click();

  await expect(page).toHaveURL(new RegExp(`${entryUrl}$`));
  const onExplore = page.getByRole("region", { name: "On Explore" });
  await expect(onExplore).toContainText("No reactions yet");
  await expect(onExplore).toContainText("Everyone on Sunset Soul can see it, with your story.");

  // On Explore: first name and town only, never the names in the photo.
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Explore" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Explore" })).toBeVisible();
  const card = page.locator("li", { hasText: "The sky went gold, then pink, over the water." }).first();
  await expect(card).toBeVisible();
  await expect(card).not.toContainText("Smoke Friend");
  // On your own sunset, the counts only (#99, M7).
  await expect(card.getByRole("group", { name: "Reactions" })).toHaveCount(0);
  await expect(card.getByLabel("No reactions yet")).toBeVisible();

  // Someone else reacts right from the list: one tap counts, the word shows on the ones they
  // tapped, another tap takes it back, and it's kept.
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await signUp(otherPage, "Smoke Explorer", `smoke-explorer-${Date.now()}@example.com`, `Smoke-${crypto.randomUUID()}`);
  await otherPage.goto("/explore");
  const theirCard = otherPage.locator("li", { hasText: "The sky went gold, then pink, over the water." }).first();
  const row = theirCard.getByRole("group", { name: "Reactions" });
  await expect(row.getByRole("button")).toHaveCount(3);
  await expect(row).not.toContainText("Sending hugs");
  const love = row.getByRole("button", { name: /^Love this!/ });
  const great = row.getByRole("button", { name: /^Great shot!/ });
  await expect(love).toHaveAttribute("aria-pressed", "false");
  await expect(row).not.toContainText("Love this!");
  await love.click();
  await expect(love).toHaveAttribute("aria-pressed", "true");
  await expect(love).toHaveAccessibleName("Love this!, 1");
  await expect(row).toContainText("Love this!");
  await great.click();
  await expect(great).toHaveAccessibleName("Great shot!, 1");
  await love.click();
  await expect(love).toHaveAttribute("aria-pressed", "false");
  await expect(love).toHaveAccessibleName("Love this!");
  await otherPage.reload();
  await expect(great).toHaveAttribute("aria-pressed", "true");
  await expect(love).toHaveAttribute("aria-pressed", "false");
  // The opened sunset agrees, with the words on all three (M8).
  await theirCard.getByRole("link").click();
  await expect(otherPage.getByRole("heading", { name: /^Tap to let .+ know you saw it$/ })).toBeVisible();
  await expect(otherPage.getByRole("button", { name: /Great shot!/ })).toHaveAttribute("aria-pressed", "true");
  await expect(otherPage.getByRole("button", { name: /Wow!/ })).toBeVisible();
  await other.close();

  await page.reload();
  await expect(card.getByLabel("Great shot! 1")).toBeVisible();
  await card.getByRole("link").click();
  await expect(page.getByRole("heading", { name: "Your sunset on Explore" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What did your sunset look like this week?" })).toBeVisible();
  const photo = await page.request.get(`${new URL(page.url()).pathname.replace("/explore/", "/api/explore/")}/display`);
  expect(photo.status()).toBe(200);

  // Remove from Explore: it stays in the Journal, and the Post button comes back.
  await page.goto(entryUrl);
  await expect(page.getByRole("region", { name: "On Explore" })).toContainText("1 reaction: 👍 1");
  await page.getByRole("button", { name: "Remove from Explore" }).click();
  await expect(page.getByRole("link", { name: "Post to Explore" })).toBeVisible();
  expect((await page.request.get(photo.url())).status()).toBe(404);
});

// The privacy policy, terms and FAQ describe Explore only once it's open to everyone
// (sunset-soul-privacy-updates.md, Part 2). It's open in the e2e config, not yet on staging.
test("the privacy policy, terms and FAQ describe Explore once it's open (PRD 6.14)", async ({ page }) => {
  test.skip(deployed, "Explore is admins-only on staging, so these parts aren't shown there yet.");
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "What people see when you post on Explore" })).toBeVisible();
  await expect(page.getByText("To email you when family or friends respond to a sunset you shared, only if you said yes.")).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Posting on Explore" })).toBeVisible();
  await page.goto("/faq");
  await expect(page.locator("#is-sunset-soul-a-social-network")).toContainText("You can also post one for everyone on Sunset Soul to see.");
  await expect(page.locator("#what-s-the-difference-between-sharing-and-posting")).toContainText("Post to Explore shows it to everyone on Sunset Soul.");
});

test("delete the test entry", core, async ({ page, context }) => {
  await context.addCookies(session);
  await page.goto(entryUrl);
  await page.getByRole("button", { name: "Delete this sunset" }).click();
  await page.getByRole("dialog", { name: "Delete this sunset?" }).getByRole("button", { name: "Delete sunset" }).click();
  await expect(page).toHaveURL(/\/journal$/);
  await expect(page.locator(`a[href="${entryUrl}"]`)).toHaveCount(0);
});
