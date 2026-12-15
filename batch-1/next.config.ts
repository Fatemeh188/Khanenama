import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/security-headers";
import { resolveMapConfig } from "./src/lib/map-config";

// تصاویر آگهی روی R2 (دامنه‌ی عمومی از R2_PUBLIC_URL). بدون آن فقط تصاویر محلی/نمایشی مجازند.
const r2Host = (() => { try { return process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null; } catch { return null; } })();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: r2Host ? [{ protocol: r2Host.protocol.replace(":", "") as "https" | "http", hostname: r2Host.hostname, ...(r2Host.port ? { port: r2Host.port } : {}) }] : [],
  },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders({ dev: process.env.NODE_ENV !== "production", imageHosts: r2Host ? [r2Host.origin] : [], mapOrigin: resolveMapConfig(process.env.NEXT_PUBLIC_MAP_STYLE_URL).origin }) },
      // Service Worker هرگز نباید طولانی کش شود
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
