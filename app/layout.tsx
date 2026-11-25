import type { Metadata, Viewport } from "next";
// Shared design tokens, bb- classes and bb- keyframes (same file the games use).
import "@/games/_shared/theme.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "BlackBox",
  description: "Timed checkpoint puzzle event",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        {/* Plain <link> (not next/font) so the family names match the theme tokens
            --font:'Space Grotesk' and --mono:'JetBrains Mono' used by the games. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
