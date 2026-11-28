import { copyrightLine } from "@/lib/copyright";
import { colors, radius } from "@/lib/design-tokens.generated";

export type EmailMessage = { to: string; subject: string; text: string; html: string };

type EmailEnv = Pick<CloudflareEnv, "EMAIL" | "EMAIL_FROM" | "NEXTJS_ENV">;

// In local development the message is logged instead of sent, so sign-in links can be
// copied from the `next dev` output. The smoke tests also set E2E_MAILBOX_URL (wrangler.e2e.jsonc):
// the server's output can arrive in bursts, late, so each email is posted to the tests' mailbox too.
export async function sendEmail(env: EmailEnv, message: EmailMessage): Promise<void> {
  if (env.NEXTJS_ENV === "development") {
    console.log(`[email] to=${message.to} subject="${message.subject}"\n${message.text}`);
    const mailbox = (env as { E2E_MAILBOX_URL?: string }).E2E_MAILBOX_URL;
    if (mailbox) {
      await fetch(mailbox, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(message) }).catch((error) =>
        console.error("E2E mailbox unreachable:", error),
      );
    }
    return;
  }
  await env.EMAIL.send({ from: env.EMAIL_FROM, ...message });
}

// The horizontal logo for light backgrounds, served from the app's public/ folder. Emails need a
// PNG with an absolute URL; the link we're sending is on the app's own domain, so it gives the origin.
export const EMAIL_LOGO_PATH = "/brand/sunset-soul-logo-horizontal-transparent-for-light-backgrounds.png";

type LinkEmail = {
  /** A heading above the text (the S7 email's "Welcome back"). */
  heading?: string;
  paragraphs: string[];
  action: string;
  url: string;
  /** A second, smaller link under the button: "Want to use a password?" Choose a new password. */
  second?: { question: string; label: string; url: string };
  footer?: string;
};

const IGNORE = "If you didn't ask for this, you can ignore this email.";

function linkEmail(to: string, subject: string, email: LinkEmail): EmailMessage {
  const footer = email.footer ?? IGNORE;
  const lines = [
    ...(email.heading ? [email.heading] : []),
    ...email.paragraphs,
    `${email.action}: ${email.url}`,
    ...(email.second ? [`${email.second.question} ${email.second.label}: ${email.second.url}`] : []),
    footer,
    copyrightLine(),
  ];
  return { to, subject, text: lines.join("\n\n"), html: linkEmailHtml({ ...email, footer }) };
}

// Simple table layout with inline styles, which email apps understand. Light colours from the
// design system: emails are read on white or cream more often than not.
function linkEmailHtml(email: LinkEmail & { footer: string }): string {
  const c = colors.light;
  const href = escapeHtml(email.url);
  const logo = escapeHtml(`${new URL(email.url).origin}${EMAIL_LOGO_PATH}`);
  const sans = "'Atkinson Hyperlegible', Verdana, Arial, sans-serif";
  const serif = "'Fraunces', Georgia, 'Times New Roman', serif";
  const heading = email.heading
    ? `<tr><td style="font-family:${serif};font-size:32px;line-height:38px;font-weight:bold;color:${c.ink};padding-bottom:16px;">${escapeHtml(email.heading)}</td></tr>\n`
    : "";
  const paragraphs = email.paragraphs
    .map((p) => `<tr><td style="font-size:18px;line-height:26px;color:${c.ink};padding-bottom:16px;">${escapeHtml(p)}</td></tr>`)
    .join("\n");
  const second = email.second
    ? `<tr><td style="font-size:18px;line-height:26px;color:${c.ink};padding-bottom:24px;">${escapeHtml(email.second.question)}<br><a href="${escapeHtml(email.second.url)}" style="color:${c.ink};font-weight:bold;text-decoration:underline;">${escapeHtml(email.second.label)}</a></td></tr>\n`
    : "";
  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:${c.surfacePage};color:${c.ink};font-family:${sans};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.surfacePage};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
<tr><td style="padding-bottom:24px;"><img src="${logo}" alt="Sunset Soul" width="180" height="48" style="display:block;border:0;width:180px;height:auto;"></td></tr>
${heading}${paragraphs}
<tr><td style="padding:8px 0 24px;"><a href="${href}" style="display:inline-block;background:${c.action};color:${c.onAction};font-size:17px;font-weight:bold;line-height:22px;text-decoration:none;padding:15px 24px;border-radius:${radius.md}px;">${escapeHtml(email.action)}</a></td></tr>
${second}<tr><td style="font-size:15px;line-height:20px;color:${c.inkMuted};padding-bottom:24px;">${escapeHtml(email.footer)}</td></tr>
<tr><td style="font-size:13px;line-height:18px;color:${c.inkMuted};">${escapeHtml(copyrightLine())}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Sign-in links and S7's button work for this long (Sign In Build Spec 1.2). */
export const MAGIC_LINK_MINUTES = 15;

export function magicLinkEmail(to: string, url: string): EmailMessage {
  return linkEmail(to, "Your Sunset Soul sign-in link", {
    paragraphs: [`Use this link to sign in to Sunset Soul. It expires in ${MAGIC_LINK_MINUTES} minutes.`],
    action: "Sign in",
    url,
  });
}

export function verifyEmailEmail(to: string, url: string): EmailMessage {
  return linkEmail(to, "Confirm your email for Sunset Soul", {
    paragraphs: ["Confirm your email address to finish creating your Sunset Soul account."],
    action: "Confirm email",
    url,
  });
}

export function resetPasswordEmail(to: string, url: string): EmailMessage {
  return linkEmail(to, "Reset your Sunset Soul password", {
    paragraphs: ["Use this link to choose a new password for Sunset Soul. It expires in 1 hour."],
    action: "Reset password",
    url,
  });
}

/**
 * S7 (Sign In Build Spec 1.1, picture 45): someone tried to create an account with an email that
 * already has one. The screen looks the same either way; this email tells the real owner, with a
 * sign-in link and a way to choose a password.
 */
export function existingAccountEmail(to: string, url: string): EmailMessage {
  return linkEmail(to, "You already have a Sunset Soul account", {
    heading: "Welcome back",
    paragraphs: [
      "Someone, probably you, tried to create a new account with this email. You already have one, so there's no need to sign up again.",
      `Tap below to go straight to your Journal. The button works for ${MAGIC_LINK_MINUTES} minutes.`,
    ],
    action: "Sign in to your Journal",
    url,
    second: { question: "Want to use a password?", label: "Choose a new password", url: `${new URL(url).origin}/sign-in?mode=forgot` },
    footer: "If this wasn't you, you can ignore this email. Nothing has changed on your account.",
  });
}
