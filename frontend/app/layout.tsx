
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "leaflet/dist/leaflet.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Brulys | Discover Activities",
  description:
    "Discover activities, meet people, and build connections with Brulys.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header
          style={{
            background: "#adb299",
            padding: "18px 24px",
          }}
        >
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <Link
              href="/"
              style={{
                fontSize: 28,
                fontWeight: 800,
                color: "#292d24",
                textDecoration: "none",
                letterSpacing: 1,
              }}
            >
              BRULYS
            </Link>
          </div>
        </header>

        {children}
      </body>
    </html>
  );
}
