import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
let apiHostPattern:
  | {
      protocol: "http" | "https";
      hostname: string;
      port?: string;
      pathname: string;
    }
  | undefined;

if (apiUrl) {
  try {
    const parsed = new URL(apiUrl);
    const protocol = parsed.protocol.replace(":", "");
    if (protocol === "http" || protocol === "https") {
      apiHostPattern = {
        protocol,
        hostname: parsed.hostname,
        ...(parsed.port ? { port: parsed.port } : {}),
        pathname: "/uploads/**",
      };
    }
  } catch {
    // Ignore invalid NEXT_PUBLIC_API_URL at build time.
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.onrender.com",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: "/uploads/**",
      },
      ...(apiHostPattern ? [apiHostPattern] : []),
    ],
  },
};

export default nextConfig;
