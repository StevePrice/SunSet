// The FAQ page's words (MVP PRD 6.13b), exactly as in sunset-soul-faq-page.md (the team's notes in
// italics there stay out). The page and its structured data (FAQPage) both come from here, so they
// always match. The FAQ describes how the app works: a change to a feature it mentions updates the
// answer here in the same release.
//
// Inside answers: **bold**, and [words](#anchor) for a link.

export const FAQ_UPDATED = new Date("2026-12-27");

export const ABOUT = {
  heading: "About Sunset Soul",
  photo: {
    src: "/about-louise-steve.jpg",
    width: 768,
    height: 768,
    alt: "Louise and Steve sitting on a rocky overlook at sunset, raising glasses, with mountains and a golden sun behind them.",
  },
  paragraphs: [
    "We're Louise and Steve. When we met less than a year ago, we discovered a shared love of sunsets. Whether traveling together or simply enjoying the end of an ordinary day, we found ourselves capturing sunset memories and sharing them with family and friends.",
    "We soon realized that it wasn't just about the photo. Every sunset had a story: where we were, who we were with, and what made that moment special.",
    "With Steve's background in data science and Louise's in product management, Sunset Soul became our passion project. We wanted to create a special place where people could capture their sunsets, tell their stories in their own voice, and share those moments with the people who matter most.",
  ],
};

export const QUESTIONS_INTRO = "Everything you need to know about keeping your sunsets and the stories behind them.";

export type FaqQuestion = { question: string; answer: string[] };
export type FaqGroup = { id: string; title: string; questions: FaqQuestion[] };

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: "basics",
    title: "The basics",
    questions: [
      {
        question: "What is Sunset Soul?",
        answer: [
          "Sunset Soul is a web app for keeping your sunset photos together with the stories behind them. You save a sunset you love, tell the story in your own words or your own voice, and share it with the people who matter. It's free during beta, and there's nothing to download.",
        ],
      },
      {
        question: "Is there an app for saving sunset photos with the story behind them?",
        answer: [
          "Yes. Sunset Soul was made for exactly that. Each sunset in your Journal keeps the photo, the date and place, the story of that moment, who you were with, and what your friends said when you shared it, all in one place.",
        ],
      },
      {
        question: "How is Sunset Soul different from keeping sunset photos on my phone?",
        answer: [
          "Your phone captures the photo; Sunset Soul preserves the moment.",
          "In your camera roll, beautiful sunsets can easily get lost among hundreds of everyday photos, and the memories behind them begin to fade.",
          "With Sunset Soul, each sunset has a special place of its own: your photo, the story behind it told in your own words or voice, and the heartfelt responses from family and friends.",
          "Over time, your sunset Journal becomes more than a collection of beautiful photos. It becomes a collection of meaningful moments in your life.",
        ],
      },
      {
        // Changes with Explore (sunset-soul-plan-explore.md), with "Who can see my sunsets?".
        question: "Is Sunset Soul a social network?",
        answer: [
          "No. Sunset Soul has no public feed, no followers and no likes from strangers. Your sunsets are private until you choose to share one, and you decide exactly who gets it.",
        ],
      },
      {
        question: "Who is Sunset Soul for?",
        answer: [
          "Sunset Soul is for anyone who has stopped to watch a sunset and wanted to remember it. You don't need to be a photographer or good with technology.",
        ],
      },
      {
        question: "Who created Sunset Soul?",
        answer: ["Sunset Soul was created by Louise and Steve. You can read our story in [About Sunset Soul](#about), at the top of this page."],
      },
    ],
  },
  {
    id: "getting-started",
    title: "Getting started",
    questions: [
      {
        question: "Do I need to download an app?",
        answer: [
          "No. Sunset Soul works in the web browser on your phone, tablet or computer. Go to **sunsetsoulstories.com**, tap **Start your own Journal**, and sign in with your email.",
        ],
      },
      {
        question: "Does Sunset Soul work on iPhone and Android?",
        answer: [
          "Yes. Sunset Soul works on iPhone and Android phones in the web browser you already use, such as Safari or Chrome. It isn't in the App Store or Google Play yet.",
        ],
      },
      { question: "How much does Sunset Soul cost?", answer: ["Sunset Soul is free during beta."] },
      {
        question: "Can I add sunset photos I already have?",
        answer: [
          "Yes. When you add a sunset, **Choose from your photos** comes first, so you can start with a favorite you already have. Sunset Soul fills in the date the photo was taken, and the place too if your phone saved the location with the photo.",
        ],
      },
      {
        question: "Can I save sunrises too?",
        answer: [
          "Yes. Sunrises go in the same Journal as your sunsets. Sunset Soul labels each one Sunrise or Sunset from the time the photo was taken, and you can change the label with one tap.",
        ],
      },
      {
        question: "Do I need to be a good photographer?",
        answer: ["No. Any photo from your phone works. Sunset Soul is about the moment and the story, not about taking a perfect picture."],
      },
    ],
  },
  {
    id: "your-story",
    title: "Telling your story",
    questions: [
      {
        question: "How do I add a story to a sunset photo?",
        answer: [
          "After you choose a photo, tap **Add your story** and type what happened. If you'd rather say it out loud, tap the microphone under **Rather talk than type?** If you're not sure what to say, **Need ideas?** offers a few questions about your photo to get you started. A story is always optional.",
        ],
      },
      {
        question: "Can I record my story instead of typing it?",
        answer: [
          "Yes. You can tell your story out loud, and Sunset Soul writes it down for you. It also keeps the recording, so you, and anyone you choose to share it with, can hear the story in your own voice. Your recording stays private until you share it.",
        ],
      },
      {
        // Confirmed by Steve, December 2: check again if the AI services change.
        question: "Does Sunset Soul use AI?",
        answer: [
          "Yes, Sunset Soul uses AI in a few helpful ways. It suggests a title for each sunset (which you can change), writes down the story you tell out loud, offers story ideas when you ask, and can help polish your words if you want it to. The AI services Sunset Soul uses, Anthropic's Claude and Cloudflare, don't use your photos, stories or recordings to train their AI models. Sunset Soul never recognizes faces or identifies the people in your photos.",
        ],
      },
    ],
  },
  {
    id: "sharing",
    title: "Sharing with family and friends",
    questions: [
      {
        question: "How can I share photos with family members who don't use apps?",
        answer: [
          "Tap **Share with family and friends** and send a link by text, email or any app on your phone. Your family opens the link in their web browser and sees the photo and the story. They don't need an app, an account or a password.",
        ],
      },
      {
        question: "Can friends reply to a sunset I share?",
        answer: [
          "Yes. Friends can tap one or more of four reactions (**Wow**, **Wish I was there**, **Love this!** and **Sending hugs**) and add to the story by typing or by speaking for up to a minute. Only you see their names and what they add.",
        ],
      },
      {
        question: "Can my family hear the story in my voice?",
        answer: [
          "Yes. If you told your story out loud, you can choose **With my voice** when you share. Your family sees a button that says **Hear [your name] tell it**, so they can listen to you tell the story.",
        ],
      },
      {
        question: "Can I send someone all the sunsets we've watched together?",
        answer: [
          "Yes. When you note who's in a sunset photo, Sunset Soul keeps those sunsets together (for example, **Sunsets with Steve**). From there you can send that person all of them at once with one link, and leave out any you'd rather not include.",
        ],
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy and safety",
    questions: [
      {
        question: "Who can see my sunsets?",
        answer: [
          "Only you, until you share one. When you share a sunset, anyone with its link can see it, so send it only to the people you want to have it. You can stop sharing at any time, and shared sunsets aren't listed in Google or other search engines.",
        ],
      },
      {
        question: "Does Sunset Soul show where my photo was taken?",
        answer: [
          'Sunset Soul never shows anyone your exact location. Friends see only the place name you choose, such as "Carlsbad, California", and you can change it or remove it before you share.',
        ],
      },
      {
        question: "Does Sunset Soul use face recognition?",
        answer: ["No. Sunset Soul never uses face recognition, at any stage. If you want to note who's in a photo, you type their name yourself."],
      },
      {
        // Friends Become Users (Phase 4g) shipped: copies friends saved stay with them.
        question: "Can I delete my account and my sunsets?",
        answer: [
          "Yes. Go to **You**, then **Delete my account**. Your account and all your sunsets are deleted. Copies that friends saved to their own Journals stay with them.",
        ],
      },
      {
        question: "How do I contact Sunset Soul?",
        answer: [
          "Use the **Feedback** link at the bottom of every page, or email **hello@sunsetsoulstories.com**. We read every message, especially during beta.",
        ],
      },
    ],
  },
];

/** A question's anchor, so Louise can link to one answer: "Do I need to download an app?" → do-i-need-to-download-an-app. */
export function questionId(question: string): string {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export type Inline = { text: string; bold?: boolean; href?: string };

/** An answer's paragraph as pieces of text, some bold, some links. */
export function parseInline(paragraph: string): Inline[] {
  const pieces: Inline[] = [];
  const pattern = /\*\*(.+?)\*\*|\[(.+?)\]\((.+?)\)/g;
  let last = 0;
  for (const match of paragraph.matchAll(pattern)) {
    if (match.index > last) pieces.push({ text: paragraph.slice(last, match.index) });
    pieces.push(match[1] !== undefined ? { text: match[1], bold: true } : { text: match[2], href: match[3] });
    last = match.index + match[0].length;
  }
  if (last < paragraph.length) pieces.push({ text: paragraph.slice(last) });
  return pieces;
}

/** The words alone, for structured data: what the page shows, without the markup. */
export function plainText(paragraphs: string[]): string {
  return paragraphs.map((p) => parseInline(p).map((piece) => piece.text).join("")).join("\n\n");
}

/** FAQPage structured data (Build Spec SEO and AEO, section 5): every question and answer, word for word. */
/**
 * The answers that change on the day Explore opens to everyone (sunset-soul-plan-explore.md,
 * "Before friends see Explore"). Until then the FAQ describes the app without it.
 */
export const EXPLORE_ANSWERS: Record<string, string[]> = {
  "Is Sunset Soul a social network?": [
    "No. Sunset Soul has no followers and no comments from strangers. Your sunsets are private unless you choose to share them. You can also post one for everyone on Sunset Soul to see.",
  ],
  "Who can see my sunsets?": [
    "Only you, until you share one or post it on Explore. When you share a sunset, anyone with its link can see it, so send it only to the people you want to have it. You can stop sharing at any time, and shared sunsets aren't listed in Google or other search engines.",
    "When you post a sunset on Explore, everyone signed in to Sunset Soul can see the photo, its title and date, your first name and the town, and your story only if you choose to include it. Never your exact location or the names you added. You can remove it at any time, and it stays in your Journal.",
  ],
};

/** Questions that only make sense once Explore is open to everyone, first in their group (#97, M6). */
export const EXPLORE_QUESTIONS: Record<string, FaqQuestion[]> = {
  sharing: [
    {
      question: "What's the difference between sharing and posting?",
      answer: [
        "**Share with family and friends** sends a private link by text or email. Only people with the link can see your sunset.",
        "**Post to Explore** shows it to everyone on Sunset Soul.",
        "Until then, only you can see it.",
      ],
    },
  ],
};

/** The FAQ as it reads now: with the Explore answers and questions once Explore is open to everyone. */
export function faqGroups(exploreOpen: boolean): FaqGroup[] {
  if (!exploreOpen) return FAQ_GROUPS;
  return FAQ_GROUPS.map((group) => ({
    ...group,
    questions: [
      ...(EXPLORE_QUESTIONS[group.id] ?? []),
      ...group.questions.map((q) => ({ ...q, answer: EXPLORE_ANSWERS[q.question] ?? q.answer })),
    ],
  }));
}

export function faqStructuredData(groups: FaqGroup[] = FAQ_GROUPS) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((group) =>
      group.questions.map((q) => ({
        "@type": "Question",
        name: q.question,
        acceptedAnswer: { "@type": "Answer", text: plainText(q.answer) },
      })),
    ),
  };
}
