import type { Metadata } from "next";
import { DM_Sans, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ProLearner — Learn smarter",
  description:
    "A focused streaming-style workspace for courses, progress, and video lessons.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full ${outfit.variable} ${dmSans.variable}`}
    >
      <body
        className={`${dmSans.className} relative min-h-full overflow-x-hidden bg-pl-night text-slate-100 antialiased`}
      >
        <div
          className="pointer-events-none fixed inset-0 bg-app-radials opacity-100"
          aria-hidden
        />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
