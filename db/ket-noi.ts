/**
 * db/ket-noi.ts — mở kết nối tới Postgres, dùng chung cho cả app.
 *
 * Pool = "hồ" giữ sẵn vài kết nối, ai cần thì mượn rồi trả, khỏi mở/đóng kết nối mỗi request (chậm).
 * Tạo LƯỜI (lần đầu gọi layDb mới tạo) để lúc `npm run build` không cần DB đang chạy.
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '@/db/schema';
import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Bài 10: chạy trên Cloudflare Workers thì có binding HYPERDRIVE (khai ở wrangler.jsonc).
 * Workers CẤM giữ kết nối từ request này sang request khác → mỗi lần gọi tạo Pool nhỏ mới,
 * Hyperdrive giữ sẵn kết nối thật tới Neon nên "mượn" rất nhanh. Ngoài Workers (Docker, test) → null.
 */
function chuoiHyperdrive(): string | null {
  try {
    const { env } = getCloudflareContext();
    const hd = (env as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE;
    return hd?.connectionString ?? null;
  } catch {
    return null;
  }
}

let pool: Pool | undefined;

export function layPool(): Pool {
  const hd = chuoiHyperdrive();
  if (hd) return new Pool({ connectionString: hd, max: 1 });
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
