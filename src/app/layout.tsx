import type { Metadata } from "next";
// Self-hosted via the `geist` package instead of next/font/google — same
// fonts, same --font-geist-sans/--font-geist-mono variable names (so
// globals.css needs no change), but the .woff2 files ship in node_modules
// instead of being fetched from fonts.googleapis.com on every dev boot.
import { GeistSans as geistSans } from "geist/font/sans";
import { GeistMono as geistMono } from "geist/font/mono";
import localFont from "next/font/local";
import "./globals.css";
import { TopProgressBar } from "@/design-system/layout/top-progress-bar";
import { SITE_URL } from "@/lib/constants";

// Headings only (text-h1/h2/h3 and the font-heading utility). Variable font,
// subset to Latin + Czech; weight, width and optical size all live in one file.
const bricolage = localFont({
  src: "../design-system/tokens/fonts/BricolageGrotesque-Variable.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Výživový poradce, trenér a masér v Brně | Martin Pavlovský",
    template: "%s | Martin Pavlovský",
  },
  description:
    "Výživa, kondiční trénink a masáže v Brně i online. Plán podle tvých dat, bez extrémů a bez výmluv. Úvodní setkání zdarma.",
  openGraph: {
    type: "website",
    locale: "cs_CZ",
    siteName: "Martin Pavlovský",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="cs"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <TopProgressBar />
        {children}
      </body>
    </html>
  );
}
