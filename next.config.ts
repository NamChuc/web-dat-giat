import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bài 6: build ra .next/standalone (server.js + đúng thư viện cần chạy) để Dockerfile chép vào image nhỏ.
  // npm run dev không bị ảnh hưởng. Docs: https://nextjs.org/docs/app/api-reference/config/next-config-js/output
  output: 'standalone',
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
};

export default nextConfig;
