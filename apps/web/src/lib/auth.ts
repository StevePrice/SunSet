import { getCloudflareContext } from "@opennextjs/cloudflare";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { drizzle } from "drizzle-orm/node-postgres";
import { headers } from "next/headers";
import { connection } from "next/server";
import { Client } from "pg";
import * as schema from "@/db/schema";
import { connectClient } from "@/lib/db";
import { linkVisitor, REF_COOKIE, track } from "@/lib/analytics";
import { existingAccountEmail, MAGIC_LINK_MINUTES, magicLinkEmail, resetPasswordEmail, sendEmail, verifyEmailEmail } from "@/lib/email";
import {
  cookieFromHeader,
  HOME_VISITOR_COOKIE,
  homeDistinctIdFor,
  parseHomeVisitorId,
  parseUtmCookie,
  UTM_COOKIE,
  utmProperties,
} from "@/lib/home-tracking";
import { hashPassword, verifyPassword } from "@/lib/password";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password-rules";
import { onSessionStart, parseAdminEmails } from "@/lib/user-admin";

type ProviderEnv = Pick<
  CloudflareEnv,
  "GOOGLE_CLIENT_ID" | "GOOGLE_CLIENT_SECRET" | "APPLE_CLIENT_ID" | "APPLE_CLIENT_SECRET"
>;

export function enabledSocialProviders(env: ProviderEnv) {
  return {
    google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    apple: Boolean(env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET),
  };
}

// Where someone chooses a new password, and the field it arrives in.
const NEW_PASSWORD_FIELDS: Record<string, string> = {
  "/sign-up/email": "password",
  "/reset-password": "newPassword",
  "/change-password": "newPassword",
};

export function createAuth(env: CloudflareEnv, client: Client, runInBackground: (task: Promise<unknown>) => void) {
  const providers = enabledSocialProviders(env);
  // Set just before asking the magic-link plugin for a link to send as S7 ("You already have an
  // account") instead of the usual sign-in email. A fresh auth is made for each request, so this
  // can't leak between people, and nobody can ask for S7 from outside (it isn't a request field).
  let existingAccount: string | null = null;
  const auth = betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(client, { schema }), { provider: "pg", schema, usePlural: true }),
    telemetry: { enabled: false },
    // Apple posts its sign-in response back from its own origin.
    trustedOrigins: providers.apple ? ["https://appleid.apple.com"] : [],
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      // Work Better Auth finishes after responding, such as sending the verification email.
      backgroundTasks: { handler: runInBackground },
    },
    rateLimit: { storage: "database" },
    hooks: {
      // Better Auth checks only the length, so the other password rules are checked here.
      before: createAuthMiddleware(async (ctx) => {
        const field = NEW_PASSWORD_FIELDS[ctx.path];
        const password: unknown = field && ctx.body?.[field];
        const problem = typeof password === "string" ? passwordProblem(password) : null;
        if (problem) throw APIError.from("BAD_REQUEST", { message: problem, code: "PASSWORD_TOO_WEAK" });
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // "from_share": they came from a friend's share page ("Start your own sunset Journal").
          // "from_invite": they came from an invite a user sent (PRD 6.12d).
          // "from_home": they tapped Start your own Journal on the homepage (Homepage Build Spec 5),
          // with the campaign their link came from; their homepage visit is linked to the account.
          after: async (user, context) => {
            const cookie = context?.request?.headers.get("cookie");
            const ref = cookieFromHeader(cookie, REF_COOKIE);
            const homeVisitor = parseHomeVisitorId(cookieFromHeader(cookie, HOME_VISITOR_COOKIE));
            if (homeVisitor) await linkVisitor(user.id, homeDistinctIdFor(homeVisitor));
            await track("signed_up", user.id, {
              from_share: ref === "share",
              from_invite: ref === "invite",
              from_home: ref === "home",
              ...utmProperties(parseUtmCookie(cookieFromHeader(cookie, UTM_COOKIE))),
            });
          },
        },
      },
      session: {
        // Every sign-in method ends in a new session, so this one check covers password, magic link,
        // Google and Apple. It also gives ADMIN_EMAILS accounts their role.
        create: {
          before: async (session) => {
            const { allowed } = await onSessionStart(drizzle(client, { schema }), session.userId, parseAdminEmails(env.ADMIN_EMAILS));
            if (!allowed) {
              throw APIError.from("FORBIDDEN", {
                message: "This account has been disabled. Contact support if you think that is a mistake.",
                code: "ACCOUNT_DISABLED",
              });
            }
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      requireEmailVerification: true,
      password: { hash: hashPassword, verify: verifyPassword },
      sendResetPassword: ({ user, url }) => sendEmail(env, resetPasswordEmail(user.email, url)),
      // Sign In Build Spec 1.1: signing up with an email that already has an account still shows
      // the same "check your email" screen (so the form can't be used to find out who has an
      // account), but now the owner gets an email: a sign-in link (S7) if the account is
      // confirmed, or the confirmation email again if it isn't. Their password doesn't change.
      onExistingUserSignUp: async ({ user }, request) => {
        if (!user.emailVerified) {
          await auth.api.sendVerificationEmail({ body: { email: user.email, callbackURL: "/journal" }, headers: request?.headers ?? new Headers() });
          return;
        }
        existingAccount = user.email.toLowerCase();
        try {
          await auth.api.signInMagicLink({
            body: { email: user.email, callbackURL: "/journal", errorCallbackURL: "/sign-in?link=expired" },
            headers: request?.headers ?? new Headers(),
          });
        } finally {
          existingAccount = null;
        }
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      // An unconfirmed account signing in with its password gets a new confirmation link, so the
      // form's "We've sent you a new link" is true (Sign In Build Spec 1.3).
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) => sendEmail(env, verifyEmailEmail(user.email, url)),
    },
    socialProviders: {
      ...(providers.google && {
        google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
      }),
      ...(providers.apple && {
        apple: { clientId: env.APPLE_CLIENT_ID, clientSecret: env.APPLE_CLIENT_SECRET },
      }),
    },
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_MINUTES * 60,
        sendMagicLink: ({ email, url }) =>
          sendEmail(env, email.toLowerCase() === existingAccount ? existingAccountEmail(email, url) : magicLinkEmail(email, url)),
      }),
      nextCookies(), // must stay last
    ],
  });
  return auth;
}

export type Auth = ReturnType<typeof createAuth>;

// Like withDb: Hyperdrive pools connections on Cloudflare's side, so each request opens one
// client (a node-postgres Pool hangs and drops connections on Workers). It closes once the
// request and any background tasks are done.
export async function withAuth<T>(fn: (auth: Auth) => Promise<T>): Promise<T> {
  const { env, ctx } = await getCloudflareContext({ async: true });
  const { client, end } = await connectClient(env.HYPERDRIVE.connectionString);
  const backgroundTasks: Promise<unknown>[] = [];
  try {
    return await fn(createAuth(env, client, (task) => backgroundTasks.push(task)));
  } finally {
    ctx.waitUntil(
      Promise.allSettled(backgroundTasks).then((results) => {
        for (const result of results) {
          if (result.status === "rejected") console.error("Auth background task failed:", result.reason);
        }
        return end();
      }),
    );
  }
}

// The one place pages read the signed-in user. Call it inside a <Suspense> boundary.
export async function getCurrentUser() {
  // Better Auth generates random IDs, so session reads must wait for a real request
  // rather than run during prerendering.
  await connection();
  const requestHeaders = await headers();
  const session = await withAuth((auth) => auth.api.getSession({ headers: requestHeaders }));
  if (!session) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image };
}

export async function getEnabledSocialProviders() {
  const { env } = await getCloudflareContext({ async: true });
  return enabledSocialProviders(env);
}
