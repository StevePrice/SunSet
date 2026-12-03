import { describe, expect, it } from "vitest";
import { CONTACT_EMAIL, REDIRECT_HOSTS, SITE_HOST, siteRedirects } from "@/lib/site";

describe("site redirects", () => {
  it("sends every old and bare address to the main site, keeping the path", () => {
    const redirects = siteRedirects();
    expect(redirects.map((r) => r.has[0].value)).toEqual(["sunsetsoulstories.com", "www.sunsetsoul.app", "sunsetsoul.app", "staging.sunsetsoul.app"]);
    for (const redirect of redirects) {
      expect(redirect).toMatchObject({ source: "/:path*", destination: "https://www.sunsetsoulstories.com/:path*", permanent: true });
    }
  });

  it("never redirects the main site to itself", () => {
    expect(REDIRECT_HOSTS).not.toContain(SITE_HOST);
  });

  it("emails from the main domain", () => {
    expect(CONTACT_EMAIL.split("@")[1]).toBe(SITE_HOST.replace(/^www\./, ""));
  });
});
