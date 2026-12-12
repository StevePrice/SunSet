import { describe, expect, it } from "vitest";
import { claimCookieValue, formatClaimRef, parseClaimCookie, parseClaimRef } from "./claims";

const id = "A".repeat(22);
const token = "b".repeat(22);

describe("claim links", () => {
  it("round-trips a personal link and a set link", () => {
    expect(parseClaimRef(formatClaimRef({ kind: "share", shareId: id, token }))).toEqual({ kind: "share", shareId: id, token });
    expect(parseClaimRef(formatClaimRef({ kind: "set", setId: id }))).toEqual({ kind: "set", setId: id });
  });

  it("refuses anything else", () => {
    for (const value of [null, "", "s.short.token", `s.${id}`, `set.${id}.x`, `x.${id}`, `s.${id}.${token}.x`, `set.${id}!`]) {
      expect(parseClaimRef(value)).toBeNull();
    }
  });

  it("remembers whether the check screen was offered", () => {
    const ref = { kind: "share" as const, shareId: id, token };
    expect(parseClaimCookie(claimCookieValue(ref))).toEqual({ ref, offered: false });
    expect(parseClaimCookie(claimCookieValue(ref, true))).toEqual({ ref, offered: true });
    expect(parseClaimCookie("nonsense~o")).toBeNull();
  });
});
