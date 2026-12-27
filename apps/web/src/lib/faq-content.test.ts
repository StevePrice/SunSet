import { describe, expect, it } from "vitest";
import { FAQ_GROUPS, faqStructuredData, parseInline, plainText, questionId } from "./faq-content";

describe("FAQ content", () => {
  it("reads bold words and links in an answer", () => {
    expect(parseInline("Go to **sunsetsoulstories.com**, then [About Sunset Soul](#about).")).toEqual([
      { text: "Go to " },
      { text: "sunsetsoulstories.com", bold: true },
      { text: ", then " },
      { text: "About Sunset Soul", href: "#about" },
      { text: "." },
    ]);
    expect(plainText(["Tap **Share**.", "See [it](#x)."])).toBe("Tap Share.\n\nSee it.");
  });

  it("gives each question its own anchor", () => {
    expect(questionId("Do I need to download an app?")).toBe("do-i-need-to-download-an-app");
    const ids = FAQ_GROUPS.flatMap((g) => g.questions.map((q) => questionId(q.question)));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has the five groups, with the anchors the Jump to list uses", () => {
    expect(FAQ_GROUPS.map((g) => g.id)).toEqual(["basics", "getting-started", "your-story", "sharing", "privacy"]);
  });

  it("puts every question in the structured data, word for word and without markup", () => {
    const data = faqStructuredData();
    expect(data.mainEntity).toHaveLength(FAQ_GROUPS.reduce((n, g) => n + g.questions.length, 0));
    expect(data.mainEntity[0]).toEqual({
      "@type": "Question",
      name: "What is Sunset Soul?",
      acceptedAnswer: { "@type": "Answer", text: expect.stringMatching(/^Sunset Soul is a web app/) },
    });
    expect(JSON.stringify(data)).not.toMatch(/\*\*|\]\(/);
  });

  it("follows the page's style rule: no long dashes", () => {
    expect(JSON.stringify(FAQ_GROUPS)).not.toMatch(/[—–]/);
  });
});
