// What a new password needs. The forms check it before sending, and auth.ts checks it again on the
// server. Passwords chosen before these rules still work: only choosing a new one is checked.

export const MIN_PASSWORD_LENGTH = 10;

export const PASSWORD_HINT =
  "At least 10 characters, with a capital letter, a small letter, a number, and a symbol (like ! or -)";

// Letters and numbers in any language count. A symbol is anything else, including a space, so a
// short sentence works.
const NEEDS: [RegExp, string][] = [
  [/\p{Lu}/u, "a capital letter"],
  [/\p{Ll}/u, "a small letter"],
  [/\p{N}/u, "a number"],
  [/[^\p{L}\p{M}\p{N}]/u, "a symbol (like ! or -)"],
];

/** What to say about a new password that doesn't follow the rules, naming only what's missing. Null when it's fine. */
export function passwordProblem(password: string): string | null {
  const missing = NEEDS.filter(([pattern]) => !pattern.test(password.normalize("NFKC"))).map(([, name]) => name);
  const add = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}` : missing[0];
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Please use at least ${MIN_PASSWORD_LENGTH} characters${add ? `, and add ${add}` : ""}.`;
  return add ? `Almost there. Please add ${add}.` : null;
}
