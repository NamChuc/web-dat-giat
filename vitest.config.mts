// Cấu hình vitest: cho test hiểu đường dẫn "@/lib/..." giống như Next.js (tsconfig "paths")
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Test DB đọc DATABASE_URL từ .env ở máy dev; CI không có .env mà đặt sẵn biến môi trường
try {
  process.loadEnvFile('.env');
} catch {}

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./', import.meta.url)) },
  },
  test: { include: ['**/*.test.ts'], exclude: ['node_modules/**', '.next/**'] },
});
