
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import NotificationBell from "./components/NotificationBell";
import "./globals.css";
import "leaflet/dist/leaflet.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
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
            position: "sticky",
            top: 0,
            zIndex: 1000,
            background: "white",
            borderBottom: "1px solid #e5e7eb",
            padding: "12px 20px",
          }}
        >
          <div
            style={{
              maxWidth: 1200,
              margin: "0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <Link
              href="/explore"
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: "#6d28d9",
                textDecoration: "none",
                letterSpacing: 1,
              }}
            >
              BRULYS
            </Link>

            <nav
              aria-label="Main navigation"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <Link href="/explore">Explore</Link>
              <Link href="/create-activity">Create Activity</Link>
              <Link href="/host-dashboard">Host Dashboard</Link>
              <Link href="/connections">Connections</Link>
              <Link href="/profile">Profile</Link>
              <NotificationBell />
              <Link href="/login">Log in</Link>
              <Link href="/signup">Sign up</Link>
              <Link href="/blocked-users">Blocked Users</Link>
              <Link href="/settings">Settings</Link>
            </nav>
          </div>
        </header>

        {children}
      </body>
    </html>
  );
}
