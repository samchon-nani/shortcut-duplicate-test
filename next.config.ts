import type { NextConfig } from "next";
import { frameAncestors } from "./src/lib/frame-ancestors";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Only Card Log itself and the portfolio may show it in a frame.
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: frameAncestors(process.env.NODE_ENV, process.env.PORTFOLIO_ORIGINS),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
