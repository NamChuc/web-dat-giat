/**
 * db/ket-noi.ts — mở kết nối tới Postgres, dùng chung cho cả app.
 *
 * Pool = "hồ" giữ sẵn vài kết nối, ai cần thì mượn rồi trả, khỏi mở/đóng kết nối mỗi request (chậm).
 * Tạo LƯỜI (lần đầu gọi layDb mới tạo) để lúc `npm run build` không cần DB đang chạy.
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '@/db/schema';

let pool: Pool | undefined;

export function layPool(): Pool {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Thiếu DATABASE_URL — chép .env.example thành .env');
    pool = new Pool({ connectionString: url, max: 5 });
  }
  return pool;
}

export function layDb() {
  return drizzle(layPool(), { schema });
}

/** Đóng hết kết nối (test gọi ở cuối để vitest thoát được) */
export async function dongKetNoi(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
