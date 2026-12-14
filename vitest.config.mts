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
  test: {
    include: ['**/*.test.ts'],
    exclude: ['node_modules/**', '.next/**'],
    // 7 file test cùng ghi bảng don_hang của MỘT DB. Chạy song song thì test đếm dòng (C3: trước = sau)
    // bị file khác chen vào thêm đơn → chập chờn "expected 13 to be 12" (CI PR #28, 14/12).
    // false = chạy lần lượt từng file (các test trong 1 file vốn đã chạy lần lượt).
    fileParallelism: false,
  },
});
