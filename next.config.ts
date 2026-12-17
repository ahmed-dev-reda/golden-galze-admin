import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "bhbpmqsnsftrawmdzawq.supabase.co",
        pathname: "/storage/v1/object/public/donuts/**",
      },
      {
        protocol: "https",
        hostname: "osbgxzrvzuvfqwukhmed.supabase.co",
        pathname: "/storage/v1/object/public/donuts/**",
      },
    ],
  },
  allowedDevOrigins: ["*.trycloudflare.com", "192.168.1.2"],
};

export default nextConfig;
