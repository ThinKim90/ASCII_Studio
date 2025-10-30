import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // sharp를 서버리스 함수에 올바르게 번들링
    serverComponentsExternalPackages: ['sharp'],
  },
};

export default nextConfig;
