# Sunset Soul — Build Spec: Sign In and Account Emails
**Status:** Ready for Steve · **Date:** November 28, 2026 · **Decided by:** Louise (product), designed with Claude
**For:** Steve, or Claude Code working in this repo
**Phase number:** a small fix release. Please give it a number in `app-strategy-phases.md`, or fold it into the next phase.

**Why:** Louise tapped **Create an account with a password** with an email that already had an account. The screen said "Check your email to confirm your account", and no email came. Better Auth does this on purpose: with `requireEmailVerification` on, signing up with an email that's already in use returns a normal-looking success and sends nothing, so strangers can't use the form to find out who has an account. The app never tells the real owner what to do instead. A review of the sign-in code found a few more gaps, listed below. The Sign in screen itself was never designed (PRD 6.1 still said "method TBD"), so this spec also redesigns it for our 50 to 65 audience.

**Designs:** the **Journey S · Signing in** row at the bottom of the Dark mode and Light mode pages: https://claude.ai/artifact/XCsz8MDaV7vdQPb6UM5Wd2 (S1 to S7).
**Screen pictures in this repo:** [`design/screens/`](design/screens/README.md), pictures 38–45 (Signing in).

**Code looked at:** `apps/web/src/lib/auth.ts`, `lib/email.ts`, `lib/auth-client.ts`, `app/sign-in/sign-in-form.tsx`, `app/sign-in/page.tsx`, `app/reset-password/reset-password-form.tsx`, `app/journal/page.tsx` (Better Auth 1.7.15).

---

## Part 1 · Fixes in `auth.ts` and `email.ts`

### 1.1 Email the owner when someone signs up with their email (the bug Louise hit)
- Add `emailAndPassword.onExistingUserSignUp`. Better Auth calls it in exactly this case and still returns the same generic success, so nobody learns whether the email has an account.
- In it, send a **sign-in link** with a different email: **S7 · "You already have a Sunset Soul account"**. One tap opens their Journal.
- Suggested way, reusing the magic-link plugin, which accepts `metadata`:
  ```ts
  const auth = betterAuth({
    emailAndPassword: {
      // ...existing settings
      onExistingUserSignUp: async ({ user }, request) => {
        await auth.api.signInMagicLink({
          body: { email: user.email, callbackURL: "/journal", metadata: { reason: "existing-account" } },
          headers: request?.headers ?? new Headers(),
        });
      },
    },
    plugins: [
      magicLink({
        expiresIn: 15 * 60, // 1.2
        sendMagicLink: ({ email, url, metadata }) =>
          sendEmail(env, metadata?.reason === "existing-account" ? existingAccountEmail(email, url) : magicLinkEmail(email, url)),
      }),
      // ...
    ],
  });
  return auth;
  ```
- Add `existingAccountEmail(to, url)` to `email.ts` with the copy in Part 4. Add a second link under the button, **Choose a new password**, pointing to `/sign-in?mode=forgot` (S4), for people who want a password.
- The existing account's password is **not** changed by the sign-up attempt.

### 1.2 Sign-in link works for 15 minutes, not 5
- `magicLink({ expiresIn: 15 * 60, ... })` (the default is 300 seconds).
- Update the email wording: "It expires in 15 minutes."

### 1.3 The "we've sent you a new confirmation link" message must be true
- When an unconfirmed account signs in with a password, the form says "We've sent you a new confirmation link", but nothing is sent because `emailVerification.sendOnSignIn` is off.
- Add `sendOnSignIn: true` to `emailVerification`.

### 1.4 Resend buttons
- S6 (**Send the link again**) and S3 (**Send the email again**) resend the same kind of email to the same address.
  - S6: call `signIn.magicLink` again.
  - S3: call `sendVerificationEmail({ email, callbackURL: "/journal" })`. For an email that already has a confirmed account, send S7 instead (same generic message on screen).
- After a tap, the button reads **"Sent again"** for 30 seconds and can't be tapped. The existing rate limits stay.

### 1.5 Create account no longer asks for a first name
- The Welcome screen already asks once, and `/journal` sends anyone without a name there (`if (!user.name.trim()) redirect("/welcome")`). Asking on Create account too means two places ask for the same thing.
- Send `name: ""` from the Create account form. Everyone (email link, password, Apple, Google) then gets the same Welcome screen.
- Friends coming from a personal link still get their name filled in on Welcome (Release A).

### 1.6 Email deliverability (check once)
- Before the Thanksgiving friends test, confirm `sunsetsoul.app` has SPF, DKIM and DMARC records set for Cloudflare Email Service, and send one of each email to a Gmail, an iCloud and an Outlook address to check they don't land in spam. Louise's reset email arrived, so sending works.

---

## Part 2 · Screens

**Decided November 28, 2026 (Louise):** sign in is a **normal email and password screen**. The email link stays, but as a small second choice under the Sign in button. Creating an account is a clear button at the bottom, not one of four underlined links.

| # | Screen | Route | Notes |
|---|---|---|---|
| S1 | Sign in | `/sign-in` | Logo · **Sign in to Sunset Soul** · "Your sunsets, your stories, shared with family and friends." · **Your email** · **Password** with **Show** · **Forgot your password?** · main button **Sign in** · text link **Email me a sign-in link instead** (sends a link to the email typed above, then S6) · "or" · **Continue with Apple** · **Continue with Google** (each only once set up) · "New to Sunset Soul?" outline button **Create an account** · Terms note · © line |
| S1b | Password didn't match | same | Message above the fields (see Part 3). The email stays filled in; the password clears |
| S2 | Create an account | `/sign-in?mode=sign-up` | Back · **Create your account** · "Start a Journal for your sunsets and the stories behind them." · **Your email** · **Choose a password** with **Show**, hint "At least 10 characters, with a capital letter, a small letter, a number, and a symbol (like ! or -)" · main button **Create account** · "We'll ask your first name next, so friends know who shared a sunset." · "Already have an account?" **Sign in** · Terms note. "Start your own Journal" on the Share Page still links here |
| S3 | Confirm your email | after S2 | **One more step** · "We sent an email to … Tap **Confirm email** in it to finish creating your account." · card: "Already have an account? Then the email will help you sign in instead." · **Send the email again** · **Use a different email**. Shown the same way whether or not the email already had an account |
| S4 | Reset your password | `/sign-in?mode=forgot` | Back · **Reset your password** · "…It works for 1 hour." · **Email me a reset link** · "Signed in with an email link before? This also lets you add a password." Then S6 with "reset link" and "1 hour" wording |
| S5 | Choose a new password | `/reset-password` | Restyle the existing page: logo, **Choose a new password**, **New password** with **Show** and the hint, main button **Save and sign in**. After saving, sign them in and go to `/journal` (or, if that's hard, show S1 with "Your new password is saved. Sign in below." and the email filled in) |
| S6 | Check your email | after the link choice on S1, or S4 | Envelope icon · **Check your email** · "We sent a sign-in link to louise@example.com." · card: "The link works for 15 minutes" + open it on this phone + check Junk or Spam, from hello@sunsetsoul.app · **Send the link again** (outline) · **Use a different email** |
| S7 | Email: you already have an account | email | See Part 4 |

**Rules for every screen (design system):** one main (ocean blue) button at most; text 18pt, nothing under 15pt; tap targets 48pt or more; real `<label>`s above fields (no placeholder-only fields); **Show** on every password field; the email field uses `type="email"` and `autocomplete="email"`; password fields use `current-password` or `new-password` so phones offer saved and suggested passwords; the © line at the bottom. Messages appear above the fields, never as pop-ups.

**Keep the email between screens:** what's typed on S1 is filled in on S2, S4 and S6 (pass it in the URL or keep it in the form state).

---

## Part 3 · Messages (replace the current wording)

| When | Message |
|---|---|
| Wrong password, no account, or an account with no password (Better Auth can't tell these apart for us, on purpose) | "That email and password don't match. Try again, or tap Forgot your password? to choose a new one." (If they've only ever used an email link, Forgot your password? also lets them add one.) |
| Account not confirmed yet (now true, 1.3) | "Please confirm your email first. We've sent you a new link." |
| New password too short | "Please use at least 10 characters." If other things are missing too: "Please use at least 10 characters, and add a number." |
| New password missing a capital letter, small letter, number or symbol (changed December 19, 2026; replaces the data-breach check, whose message scared new people away) | "Almost there. Please add a capital letter and a number." (names only what's missing) |
| Too many tries (rate limit) | "Too many tries. Please wait a minute and try again." |
| Sign-in link or reset link expired or already used | "That link has expired. Links work for 15 minutes (reset links for 1 hour). We can send you a new one." with **Email me a new link** |
| Account disabled | keep today's message |
| Anything else | "Something went wrong. Please try again." |

---

## Part 4 · Emails

All three existing emails keep today's layout in `email.ts` (light colours, logo, one button, © line).

| Email | Subject | Text | Button |
|---|---|---|---|
| Sign-in link (changed) | Your Sunset Soul sign-in link | "Use this link to sign in to Sunset Soul. It expires in 15 minutes." | Sign in |
| Confirm email (unchanged) | Confirm your email for Sunset Soul | "Confirm your email address to finish creating your Sunset Soul account." | Confirm email |
| Reset password (unchanged) | Reset your Sunset Soul password | "Use this link to choose a new password for Sunset Soul. It expires in 1 hour." | Reset password |
| **You already have an account (new, S7)** | You already have a Sunset Soul account | Heading "Welcome back". "Someone, probably you, tried to create a new account with this email. You already have one, so there's no need to sign up again." "Tap below to go straight to your Journal. The button works for 15 minutes." Under the button: "Want to use a password?" **Choose a new password**. Footer: "If this wasn't you, you can ignore this email. Nothing has changed on your account." | Sign in to your Journal |

---

## Done when
- Louise signs up again with her existing email: S3 appears, and within a minute she gets S7. Its button opens her Journal; her password is unchanged.
- A new person taps **Create an account**, enters an email and password, taps **Confirm email** in the email, lands on Welcome, gives a first name, and sees their Journal.
- Someone with an account signs in on S1 with email and password and lands in their Journal.
- A link opened after 15 minutes shows the expired message with **Email me a new link**.
- Someone who signed up with a password but never confirmed signs in with it: they see "Please confirm your email first. We've sent you a new link." and the email arrives.
- **Send the link again** and **Send the email again** each send one more email and then show "Sent again".
- Create account no longer asks for a first name; Welcome does.
- Each screen matches S1 to S7 in dark and light mode, at the largest phone text size without clipping.
- Emails reach Gmail, iCloud and Outlook inboxes, not spam.

## Apple and Google sign-in (optional, when Louise decides)
The code already supports both: the buttons appear once the keys are added as Worker secrets (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`). Each needs a one-time registration with the company:

- **Google (free):** in Google Cloud Console, set up the OAuth consent screen (app name, support email, privacy policy link, authorized domain `sunsetsoul.app`), then create a "Web application" OAuth client with the return address `https://staging.sunsetsoul.app/api/auth/callback/google` (and the live site's later). Sign-in only uses name, email and profile, which don't need Google's full app review. Showing the Sunset Soul name and logo on Google's screen needs a quick brand check, which typically takes 2 to 3 business days.
- **Apple ($99 a year Apple Developer Program):** create an App ID with Sign in with Apple turned on, a Services ID (this is `APPLE_CLIENT_ID`) with the domain and the return address `https://staging.sunsetsoul.app/api/auth/callback/apple`, and a private key. Apple's "client secret" is made from that key and **can't last more than 6 months**, so either generate it in `auth.ts` on each start (Better Auth's docs show how) or set a reminder to renew it. Apple lets people hide their email; those accounts get an `@privaterelay.appleid.com` address, and our emails still reach them once `hello@sunsetsoul.app` is registered with Apple as an email source.

## Open questions
- [ ] Apple and Google sign-in: turn them on for the MVP or later? (Louise and Steve; setup above)
- [ ] After **Save and sign in** on S5, can we sign the person in directly, or show S3 with the email filled in? (Steve)
