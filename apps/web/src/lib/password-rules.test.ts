import type { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import { passwordProblem } from "./password-rules";

vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("next/server", () => ({ connection: vi.fn() }));
const { createAuth } = await import("./auth");

describe("passwordProblem", () => {
  it("accepts 10 characters with all four kinds, and a short sentence", () => {
    expect(passwordProblem("Sunsets-42")).toBeNull();
    expect(passwordProblem("We saw 3 sunsets")).toBeNull();
    expect(passwordProblem("Élan été 2026")).toBeNull();
  });

  it("names only what's missing", () => {
    expect(passwordProblem("sunsets-42")).toBe("Almost there. Please add a capital letter.");
    expect(passwordProblem("SUNSETS-42")).toBe("Almost there. Please add a small letter.");
    expect(passwordProblem("Sunsets-forever")).toBe("Almost there. Please add a number.");
    expect(passwordProblem("Sunsets1234")).toBe("Almost there. Please add a symbol (like ! or -).");
    expect(passwordProblem("sunsetsoul")).toBe("Almost there. Please add a capital letter, a number and a symbol (like ! or -).");
    expect(passwordProblem("Sunset-42")).toBe("Please use at least 10 characters.");
    expect(passwordProblem("sunset")).toBe("Please use at least 10 characters, and add a capital letter, a number and a symbol (like ! or -).");
  });
});

// A weak password is refused before any database work, so a client that always fails is enough.
describe("the server's password check", () => {
  const env = {
    BETTER_AUTH_URL: "http://localhost:3000",
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-1234",
  } as unknown as CloudflareEnv;
  const noDatabase = { query: () => Promise.reject(new Error("no database")) } as unknown as Client;
  const auth = createAuth(env, noDatabase, () => {});
  const weak = { body: { code: "PASSWORD_TOO_WEAK" } };

  it("refuses a weak password when signing up, resetting and changing", async () => {
    await expect(auth.api.signUpEmail({ body: { name: "", email: "a@example.com", password: "sunsetsoul" } })).rejects.toMatchObject(weak);
    await expect(auth.api.resetPassword({ body: { newPassword: "sunsetsoul", token: "t" } })).rejects.toMatchObject(weak);
    await expect(
      auth.api.changePassword({ body: { newPassword: "sunsetsoul", currentPassword: "x" }, headers: new Headers() }),
    ).rejects.toMatchObject(weak);
  });

  it("doesn't check the password when signing in, so older ones still work", async () => {
    await expect(auth.api.signInEmail({ body: { email: "a@example.com", password: "sunsetsoul" } })).rejects.not.toMatchObject(weak);
  });
});
