import type { Metadata, Viewport } from "next";
import {
  Fraunces,
  IBM_Plex_Mono,
  Outfit,
  Source_Serif_4,
} from "next/font/google";
import { DevAgentation } from "@/components/DevAgentation";
import "./globals.css";

const brand = Fraunces({
  variable: "--font-brand",
  subsets: ["latin"],
  display: "swap",
});

const writing = Source_Serif_4({
  variable: "--font-writing",
  subsets: ["latin"],
  display: "swap",
});

const ui = Outfit({
  variable: "--font-ui",
  subsets: ["latin"],
  display: "swap",
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tectonic — Offline Markdown Editor",
  description:
    "A private, browser-based markdown editor with local autosave and PDF/DOCX export. Your writing never leaves your device.",
  applicationName: "Tectonic",
  keywords: ["markdown", "editor", "offline", "pdf", "docx", "privacy"],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#191919" },
  ],
  width: "device-width",
  initialScale: 1,
};

/**
 * Inline boot script applies the stored theme before paint to avoid a flash.
 * Reads the same localStorage key as useTheme / storage helpers.
 */
const themeBootScript = `(function(){try{var t=localStorage.getItem("tectonic:theme");var d=window.matchMedia("(prefers-color-scheme: dark)").matches;var dark=t==="dark"||(t!=="light"&&d);var r=document.documentElement;r.classList.toggle("dark",dark);r.style.colorScheme=dark?"dark":"light";}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${brand.variable} ${writing.variable} ${ui.variable} ${mono.variable} h-full antialiased`}
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static theme boot script, no user input
          dangerouslySetInnerHTML={{ __html: themeBootScript }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        {process.env.NODE_ENV === "development" ? <DevAgentation /> : null}
      </body>
    </html>
  );
}
