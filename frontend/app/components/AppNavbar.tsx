"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import NotificationBell from "./NotificationBell";

const HIDE_NAV_PATHS = new Set([
  "/",
  "/login",
  "/signup",
  "/verify-otp",
  "/explore",
]);

const NAV_LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/host-dashboard", label: "Host" },
  { href: "/connections", label: "Connections" },
  { href: "/profile", label: "Profile" },
];

export default function AppNavbar() {
  const pathname = usePathname();

  if (!pathname || HIDE_NAV_PATHS.has(pathname)) {
    return null;
  }

  const isSettingsActive = pathname === "/settings";

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        borderBottom: "1px solid #e2e8e0",
        background: "rgba(255, 255, 255, 0.96)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          padding: "10px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/explore"
            style={{
              fontWeight: 900,
              fontSize: 18,
              letterSpacing: "0.1em",
              color: "#263f32",
              textDecoration: "none",
            }}
          >
            BRULYS
          </Link>

          <nav
            aria-label="Primary navigation"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexWrap: "wrap",
            }}
          >
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 10,
                    textDecoration: "none",
                    fontSize: 13,
                    fontWeight: active ? 700 : 600,
                    color: active ? "#263f32" : "#5b6860",
                    background: active ? "#edf2e8" : "transparent",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <NotificationBell />

          <Link
            href="/settings"
            aria-current={isSettingsActive ? "page" : undefined}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              height: 38,
              padding: "0 13px",
              borderRadius: 12,
              border: "1px solid #d9e2d6",
              background: isSettingsActive ? "#263f32" : "#ffffff",
              color: isSettingsActive ? "#ffffff" : "#263f32",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Settings
          </Link>
        </div>
      </div>
    </header>
  );
}
