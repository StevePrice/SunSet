# Sunset Soul Design System

The brand's colors, type, spacing and fonts, ready to use in the Sunset Soul app.

The logo is a separate kit in `brand/logo/`, with its own usage guide (`brand/logo/LOGO-USAGE.md`).

- **Dark mode is the brand default.** Light mode follows the phone's setting.
- **Built for readers aged 50 to 65:** body text is 18pt, nothing is smaller than 15pt, and every tap target is at least 48pt.

## What's in this folder

| Folder or file | What it is | Who uses it |
|---|---|---|
| `design-tokens.json` | The single source of truth: every color (dark and light), type style, spacing, corner radius and size, in the W3C Design Tokens format. | Everyone. Change values here first. |
| `react-native/theme.ts` | The tokens for a React Native or Expo app. | React Native / Expo developers |
| `ios/SunsetSoulTheme.swift` | The tokens for a native iPhone app (SwiftUI). Colors switch with dark mode; fonts grow with Dynamic Type. | iOS developers |
| `android/res/` | Colors (light in `values`, dark in `values-night`), sizes and fonts for a native Android app. | Android developers |
| `web/tokens.css` | CSS variables for the Share Page and the website. | Web developers |
| `fonts/` | Fraunces and Atkinson Hyperlegible font files, with their open licenses (SIL OFL, free for apps). | Everyone |
| `../brand/logo/` | The logo lives outside this folder, in the separate logo kit: logo files, app store icons, favicons and `LOGO-USAGE.md`. | Everyone |

Each developer only needs the one platform folder that matches the app, plus `fonts/` and the logo kit in `brand/logo/`.

## How to add this to GitHub (no coding needed)

1. Open the app's repository on github.com.
2. Click **Add file**, then **Upload files**.
3. Drag the whole `sunset-soul-design-system` folder into the page. GitHub keeps the folders inside it.
4. Under **Commit changes**, write a short note such as "Add Sunset Soul design system".
5. Choose **Create a new branch** and click **Propose changes**. This lets your developer review it before it goes into the app.
6. Send your developer the link and point them to this README.

## For developers

### React Native / Expo

```ts
import { useFonts } from "expo-font";
import { useColorScheme } from "react-native";
import { getTheme } from "./design-system/react-native/theme";

const [loaded] = useFonts({
  "Fraunces-Regular": require("./design-system/fonts/Fraunces-Regular.ttf"),
  "Fraunces-SemiBold": require("./design-system/fonts/Fraunces-SemiBold.ttf"),
  "Fraunces-MediumItalic": require("./design-system/fonts/Fraunces-MediumItalic.ttf"),
  "AtkinsonHyperlegible-Regular": require("./design-system/fonts/AtkinsonHyperlegible-Regular.ttf"),
  "AtkinsonHyperlegible-Bold": require("./design-system/fonts/AtkinsonHyperlegible-Bold.ttf"),
  "AtkinsonHyperlegible-Italic": require("./design-system/fonts/AtkinsonHyperlegible-Italic.ttf"),
  "AtkinsonHyperlegible-BoldItalic": require("./design-system/fonts/AtkinsonHyperlegible-BoldItalic.ttf"),
});

const theme = getTheme(useColorScheme());
// <Text style={[theme.typography.story, { color: theme.colors.inkStory }]}>…</Text>
```

Each weight is its own font file, so set `fontFamily` from `theme.typography` and don't set `fontWeight` on custom-font text.

### iOS (SwiftUI)

1. Add `ios/SunsetSoulTheme.swift` and the `.ttf` files in `fonts/` to the app target.
2. List each font file under **Fonts provided by application** (`UIAppFonts`) in Info.plist.
3. Use `SunsetSoul.Colors.surfacePage`, `SunsetSoul.Typography.story`, `SunsetSoul.Spacing.space4`, and so on.

### Android

Copy the contents of `android/res/` into `app/src/main/res/`. Reference `@color/surface_page`, `@dimen/text_story` and `@font/fraunces_regular`. Dark colors load automatically from `values-night`.

### Web

Link `web/tokens.css` and keep `fonts/` beside the `web/` folder. Use `var(--ss-surface-page)` and the `.ss-story` class, for example.

## Rules that matter most

- The photo leads. Never put anything on a person's photo inside the app: no score, no logo, no text, no filters. **One exception (November 30, 2026):** the small round rarity level mark (below) in the bottom-left corner of Special-and-up photos in the Journal's Photos view.
- On images shared outside the app (share card, Stories cards), put the **horizontal logo with the "Sunset Soul" name** (`brand/logo/sunset-soul-logo-horizontal-transparent-for-dark-backgrounds.svg`, about 26pt tall) in the photo's top-left corner on a small chip of `photoScrim` with 12pt corners, so people who see a shared sunset can find the app (changed November 29, 2026, from the logo mark alone; MVP PRD 6.12c). Besides the title and story, the logo is the only thing on a shared image: no score, no web address.
- A sunrise shows a small sunrise line icon (sun on the horizon with an up arrow) and the word "Sunrise" on its date line, in `inkMuted`; sunsets show nothing extra (MVP PRD 6.11c). The Journal filter is **All · With people · Pure sky** (renamed from Pure sunset).
- Photos run full bleed (edge to edge) only at the top of Entry Detail (including just after saving) and on Stories cards. Everywhere else they are inset 16pt from the screen edges with 14pt corners (`radius.md`). No borders or frames around photos.
- The Journal has two views, switched by a two-part toggle under the title: **Stories** (inset photo cards: photo, date, title, first three lines of the story, 32pt apart) and **All photos** (a two-column grid of square photos, 8pt apart, 10pt corners, grouped under month headings, photos only). Never three columns.
- Use one `action` button per screen. Use `score` (apricot) only for the rarity level badge and mark, and `reaction-selected` (peach blush) only for tapped reactions.
- **Rarity levels replace the score number** (November 30, 2026; MVP PRD 6.4, `sunset-soul-prd-rarity-levels.md`): **Everyday · Special · Extraordinary · Once in a Lifetime**. The mark is **"Sunrise rays"**: a half sun on a straight horizon with 2, 3 or 4 thick, rounded rays (Special, Extraordinary, Once in a Lifetime), in `onScore` (navy) on a `score` (apricot) fill. **Everyday has no mark anywhere.**
  - Entry Detail: title, date and place come first, then the **level card**: the level badge (apricot pill with the mark and the level word, tappable, with a small down arrow, at least 48pt tall), the **Sky** line (the Wow reason, `caption`, `inkMuted`, with the label in `ink`) and the **Moment** line, then the story. Numbers stay inside the **Score details** row, owner only.
  - Journal: in Stories, a small level pill under the date line; in Photos, a 32pt round apricot mark in the bottom-left corner of the photo, 8pt in. Nothing for Everyday.
  - No new colors, no gold, no glow at rest. Once in a Lifetime looks like the other levels at rest; only its reveal has a single soft apricot glow (skipped under reduced motion).
- Four reactions, fixed copy, as **emoji with words** (changed December 26, 2026; before, brand line icons): 😮 **Wow**, 🌅 **Wish I was there**, ❤️ **Love this!**, 🤗 **Sending hugs**. The words always show. A tapped reaction gets the `reactionSelected` fill **and** a checkmark, never color alone.
- Navigation: on the main screens a header with the logo (36pt) and a **New sunset** button (secondary pill, camera icon), and a bottom tab bar **Journal · You** (**Journal · Explore · You** once Explore is built) with a label under every icon. Small links at the bottom of the app's screens: **Home page · FAQ · Privacy · Terms**; the You screen has **About Sunset Soul** and **Questions and help** rows (December 26, 2026). Hidden during tasks; never on the Share Page.
- No red anywhere, no drop shadows, no emoji in the interface, except the four reactions and where a notice repeats one ("Steve loved your sunset ❤️").
- `score` and `reactionSelected` are fill colors only. In light mode never use them for text or icons: show levels as an apricot badge or mark with `onScore` rays and words, and keep links and labels in `ink`.
- Draw the Live Map with the `map*` colors (water, land, coastline, pin ring and outline), never the surface colors.
- Respect the phone's text size setting and let layouts grow with it.

The full brand book, with live component previews, is in the Sunset Soul Design System on Claude.
