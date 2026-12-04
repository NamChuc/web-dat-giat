/**
 * Cấu hình drizzle-kit (công cụ dòng lệnh): đọc bảng khai báo ở db/schema.ts → sinh file SQL migration vào db/migrations.
 * npm run db:generate  = so schema.ts với migration cũ, sinh file SQL mới (chưa đụng DB)
 * npm run db:migrate   = chạy các file SQL chưa chạy vào DB (chạy lại không sao, file đã chạy thì bỏ qua)
 */
import { defineConfig } from 'drizzle-kit';

// Máy dev đọc DATABASE_URL từ .env; CI không có file .env mà đặt sẵn biến môi trường
try {
  process.loadEnvFile('.env');
} catch {}

export default defineConfig({
  schema: './db/schema.ts',
  out: './db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
