import { describe, expect, it } from "vitest";
import {
  cookieFromHeader,
  homeDistinctIdFor,
  newVisitorId,
  parseHomeButton,
  parseHomeVisitorId,
  parseUtmCookie,
  referrerHost,
  serializeUtm,
  utmFromSearchParams,
  utmProperties,
} from "./home-tracking";

describe("UTM values", () => {
  it("reads the three campaign values from a link", () => {
    expect(utmFromSearchParams(new URLSearchParams("utm_source=text&utm_campaign=beta-wave-1&x=1"))).toEqual({
      utm_source: "text",
      utm_medium: null,
      utm_campaign: "beta-wave-1",
    });
  });

  it("is null without any, and drops odd values", () => {
    expect(utmFromSearchParams(new URLSearchParams("deleted=1"))).toBeNull();
    expect(utmFromSearchParams(new URLSearchParams(`utm_source=${"x".repeat(65)}&utm_medium=<script>`))).toBeNull();
  });

  it("goes into the cookie and comes back the same", () => {
    const utm = { utm_source: "email", utm_medium: "newsletter", utm_campaign: "beta wave 1" };
    expect(parseUtmCookie(serializeUtm(utm))).toEqual(utm);
    expect(parseUtmCookie(encodeURIComponent(serializeUtm(utm)))).toEqual(utm);
    expect(parseUtmCookie(undefined)).toBeNull();
    expect(parseUtmCookie("%E0%A4%A")).toBeNull();
  });

  it("always sends all three keys", () => {
    expect(utmProperties(null)).toEqual({ utm_source: null, utm_medium: null, utm_campaign: null });
  });
});

describe("cookieFromHeader", () => {
  it("finds a cookie by its exact name", () => {
    const header = "ss_ref=home; ss_utm=utm_source=text; xss_ref=share";
    expect(cookieFromHeader(header, "ss_ref")).toBe("home");
    expect(cookieFromHeader(header, "ss_utm")).toBe("utm_source=text");
    expect(cookieFromHeader(header, "nope")).toBeNull();
    expect(cookieFromHeader(null, "ss_ref")).toBeNull();
  });
});

describe("visitor ids", () => {
  it("makes 22-character ids that parse, and rejects anything else", () => {
    const id = newVisitorId();
    expect(parseHomeVisitorId(id)).toBe(id);
    expect(parseHomeVisitorId("short")).toBeNull();
    expect(newVisitorId()).not.toBe(id);
    expect(homeDistinctIdFor(id)).toBe(`home-${id}`);
  });
});

describe("referrerHost", () => {
  it("keeps only another site's host", () => {
    expect(referrerHost("https://mail.google.com/mail/u/0/#inbox/abc", "www.sunsetsoulstories.com")).toBe("mail.google.com");
    expect(referrerHost("https://www.sunsetsoulstories.com/privacy", "www.sunsetsoulstories.com")).toBeNull();
    expect(referrerHost("not a url", null)).toBeNull();
    expect(referrerHost(null, null)).toBeNull();
  });
});

describe("parseHomeButton", () => {
  it("knows the two buttons", () => {
    expect(parseHomeButton("hero")).toBe("hero");
    expect(parseHomeButton("closing")).toBe("closing");
    expect(parseHomeButton("faq")).toBe("faq");
    expect(parseHomeButton("other")).toBeNull();
  });
});
