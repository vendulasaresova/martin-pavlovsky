import type { Metadata } from "next";
// Self-hosted via the `geist` package instead of next/font/google — same
// fonts, same --font-geist-sans/--font-geist-mono variable names (so
// globals.css needs no change), but the .woff2 files ship in node_modules
// instead of being fetched from fonts.googleapis.com on every dev boot.
import { GeistSans as geistSans } from "geist/font/sans";
import { GeistMono as geistMono } from "geist/font/mono";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { TopProgressBar } from "@/components/top-progress-bar";

export const metadata: Metadata = {
  title: {
    default: "Martin Pavlovský — výživový poradce, kondiční trenér a masér",
    template: "%s — Martin Pavlovský",
  },
  description:
    "Výživa, kondiční trénink a masáže s upřímným přístupem založeným na vědě a praxi. Bez polopravd, bez výmluv.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <TopProgressBar />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
