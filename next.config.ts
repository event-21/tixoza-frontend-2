import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Enables unauthorized() / forbidden() and the app/unauthorized.tsx 401 page.
    authInterrupts: true,
  },
};

export default nextConfig;
