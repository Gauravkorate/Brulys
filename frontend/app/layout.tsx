import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import "leaflet/dist/leaflet.css";
import AppNavbar from "./components/AppNavbar";

export const metadata: Metadata = {
  title: {
    default: "Brulys | Discover Activities",
    template: "%s | Brulys",
  },
  description:
    "Discover activities, meet people, and build connections with Brulys.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <AppNavbar />
        {children}
      </body>
    </html>
  );
}