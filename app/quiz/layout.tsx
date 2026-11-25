import type { Metadata, Viewport } from "next";
import "./quiz.css";

export const metadata: Metadata = {
  title: "The Qualifier · Black Box",
  description: "Qualifier quiz for Black Box, TECHFEST 2026",
};

export const viewport: Viewport = { themeColor: "#f5f4ef" };

/** The qualifier has its own light, minimal look; nothing from the Black Box neon theme is used here. */
export default function QuizLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {/* React hoists these into <head>. Only the /quiz pages use these fonts. */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap"
      />
      <div className="qz">{children}</div>
    </>
  );
}
