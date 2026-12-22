import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bài 6: build ra .next/standalone (server.js + đúng thư viện cần chạy) để Dockerfile chép vào image nhỏ.
  // npm run dev không bị ảnh hưởng. Docs: https://nextjs.org/docs/app/api-reference/config/next-config-js/output
  output: 'standalone',
  cacheComponents: false,
  // Bài 11 (K2): tắt header X-Powered-By để không lộ framework Next.js
  poweredByHeader: false,
  // Bài 11 (K2): gắn 4 header bảo mật chuẩn cho mọi trang & API
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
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
