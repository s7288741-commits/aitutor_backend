import type { Metadata, Viewport } from "next";
import {
  Geist,
  Geist_Mono,
  Instrument_Serif,
  Noto_Sans_Devanagari,
  Noto_Serif_Devanagari,
} from "next/font/google";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteNav } from "@/components/layout/site-nav";
import { Providers } from "@/components/providers";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

// Devanagari fallbacks for Hindi / Marathi AI feedback. Not preloaded:
// the browser fetches them only when Devanagari glyphs appear.
const notoSansDeva = Noto_Sans_Devanagari({
  variable: "--font-noto-sans-deva",
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

const notoSerifDeva = Noto_Serif_Devanagari({
  variable: "--font-noto-serif-deva",
  subsets: ["devanagari"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Mentora — Understand. Learn. Master.",
  description:
    "An adaptive AI tutor that verifies understanding, not just answers.",
};

export const viewport: Viewport = {
  themeColor: "#0b0b0a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={[
        instrumentSerif.variable,
        geistSans.variable,
        geistMono.variable,
        notoSansDeva.variable,
        notoSerifDeva.variable,
      ].join(" ")}
    >
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <a
            href="#content"
            className="type-small fixed top-3 left-3 z-[60] -translate-y-20 rounded-md bg-ivory px-4 py-2.5 text-obsidian transition-transform focus-visible:translate-y-0"
          >
            Skip to content
          </a>
          <SiteNav />
          <div id="content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
            {children}
          </div>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
