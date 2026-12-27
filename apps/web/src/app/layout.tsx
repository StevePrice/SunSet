import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { CopyrightFooter } from "@/components/copyright-footer";
import { SITE_HOST } from "@/lib/site";
import "./globals.css";

// The brand fonts, self-hosted from the design system (design-system/fonts, SIL OFL).
const fraunces = localFont({
  variable: "--font-fraunces",
  display: "swap",
  src: [
    { path: "../../../../design-system/fonts/Fraunces-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../../../design-system/fonts/Fraunces-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../../../design-system/fonts/Fraunces-MediumItalic.ttf", weight: "500", style: "italic" },
  ],
});

const atkinson = localFont({
  variable: "--font-atkinson",
  display: "swap",
  src: [
    { path: "../../../../design-system/fonts/AtkinsonHyperlegible-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../../../design-system/fonts/AtkinsonHyperlegible-Bold.ttf", weight: "700", style: "normal" },
    { path: "../../../../design-system/fonts/AtkinsonHyperlegible-Italic.ttf", weight: "400", style: "italic" },
    { path: "../../../../design-system/fonts/AtkinsonHyperlegible-BoldItalic.ttf", weight: "700", style: "italic" },
  ],
});

export const metadata: Metadata = {
  title: "Sunset Soul",
  description: "A place to keep and share the sunsets that move you.",
  // On iPhone, "Add to Home Screen" opens it full screen, named Sunset Soul (the icon is apple-icon.png).
  appleWebApp: { capable: true, title: "Sunset Soul" },
  // Canonical addresses and other links machines read use the one main address.
  metadataBase: new URL(`https://${SITE_HOST}`),
  // Hidden from search unless a page says otherwise (Keep Private Pages Out of Search, 2.1): only
  // the public pages (PUBLIC_ROBOTS) are listed, so a screen added later stays out by default.
  robots: { index: false, follow: false },
};

// Browser chrome follows the page: navy in dark mode (the brand default), cream in light mode.
export const viewport: Viewport = {
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <CopyrightFooter />
      </body>
    </html>
  );
}
