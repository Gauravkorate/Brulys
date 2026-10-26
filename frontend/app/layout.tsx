import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Geist } from "next/font/google";

import "./globals.css";
import "leaflet/dist/leaflet.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Brulys | Meet Through Experiences",
    template: "%s | Brulys",
  },
  description:
    "Discover local activities, meet people, and build meaningful connections through Brulys.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f7f8f3] text-[#263f32]">
        <header className="sticky top-0 z-40 border-b border-[#263f32]/10 bg-[#f7f8f3]/95 backdrop-blur-md">
          <div className="mx-auto flex min-h-[72px] w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              href="/"
              aria-label="Brulys home"
              className="group inline-flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39786b] focus-visible:ring-offset-4"
            >
              <span
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#345548] text-xl font-bold text-white shadow-sm transition-transform duration-200 group-hover:scale-105"
              >
                B
              </span>

              <span className="flex flex-col">
                <span className="text-xl font-extrabold tracking-[0.12em] text-[#263f32] sm:text-2xl">
                  BRULYS
                </span>

                <span className="hidden text-[10px] font-medium tracking-[0.16em] text-[#6c796d] sm:block">
                  MEET THROUGH EXPERIENCES
                </span>
              </span>
            </Link>

            <nav
              aria-label="Main navigation"
              className="flex items-center gap-2 sm:gap-3"
            >
              <Link
                href="/explore"
                className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#345548]/15 bg-white px-4 text-sm font-semibold text-[#345548] transition-colors hover:border-[#345548] hover:bg-[#edf2e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39786b] focus-visible:ring-offset-2 sm:px-5"
              >
                Explore
                <span className="ml-2" aria-hidden="true">
                  ↗
                </span>
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}