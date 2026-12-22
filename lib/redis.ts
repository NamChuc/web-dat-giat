/**
 * lib/redis.ts — kho tạm (phiên, OTP, đếm sai, giới hạn IP), dùng chung cho cả app.
 *
 * - Chạy Docker / máy dev / CI (có REDIS_URL, không có HYPERDRIVE): dùng Redis thật như Bài 4–8.
 * - Chạy trên Cloudflare Workers (có binding HYPERDRIVE) hoặc BO_NHO_TAM=postgres: dùng bảng `kho_tam`
 *   trong Postgres (đi qua Hyperdrive), giữ nguyên mọi hàm get/set/del/incr/expire/exists để phần còn lại không phải viết lại.
 */
import { createClient } from 'redis';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { layPool } from '@/db/ket-noi';

function taoClient(url: string, choToiDa: number) {
  return createClient({
    url,
    disableOfflineQueue: true,
    socket: { connectTimeout: choToiDa, reconnectStrategy: (lan) => Math.min(lan * 200, 2000) },
  });
}

/** Giao diện tối thiểu mà app + test cần từ kho tạm (cả Redis thật lẫn bảng kho_tam Postgres đều cài đủ) */
export type RedisClient = Pick<
  ReturnType<typeof taoClient>,
  'get' | 'set' | 'del' | 'incr' | 'expire' | 'exists' | 'ttl' | 'ping' | 'lPush' | 'lTrim' | 'lRange' | 'isReady' | 'destroy'
>;

/** Kho tạm tắt / không nối được. Route bắt lỗi này để trả 503. */
export class LoiRedis extends Error {}

function dangTrenWorkers(): boolean {
  if (process.env.BO_NHO_TAM === 'postgres') return true;
  try {
    const { env } = getCloudflareContext();
    return Boolean((env as { HYPERDRIVE?: unknown }).HYPERDRIVE);
  } catch {
    return false;
  }
}

/** Adapter dùng bảng `kho_tam` trong Postgres thay cho Redis (Bài 10 · S2). Lỗi DB → ném LoiRedis để route trả 503. */
function taoKhoTamPostgres(): RedisClient {
  async function chay<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (loi) {
      throw loi instanceof LoiRedis ? loi : new LoiRedis(`Kho tạm Postgres lỗi: ${(loi as Error).message}`);
    }
  }

  return {
    isReady: true,
    destroy: () => undefined as never,
    get: ((khoa: string) =>
      chay(async () => {
        const kq = await layPool().query<{ gia_tri: string }>(
          `SELECT gia_tri FROM kho_tam WHERE khoa = $1 AND (het_han IS NULL OR het_han > NOW())`,
          [khoa],
        );
        return kq.rows[0]?.gia_tri ?? null;
      })) as RedisClient['get'],
    set: ((khoa: string, giaTri: string, tuyChon?: { EX?: number }) =>
      chay(async () => {
        const giay = tuyChon?.EX ?? null;
        await layPool().query(
          `INSERT INTO kho_tam (khoa, gia_tri, het_han)
           VALUES ($1, $2, CASE WHEN $3::int IS NULL THEN NULL ELSE NOW() + ($3::int * INTERVAL '1 second') END)
           ON CONFLICT (khoa) DO UPDATE SET gia_tri = EXCLUDED.gia_tri, het_han = EXCLUDED.het_han`,
          [khoa, String(giaTri), giay],
        );
        return 'OK';
      })) as RedisClient['set'],
    del: ((khoa: string | string[]) =>
      chay(async () => {
        const ds = Array.isArray(khoa) ? khoa : [khoa];
        if (ds.length === 0) return 0;
        const kq = await layPool().query(`DELETE FROM kho_tam WHERE khoa = ANY($1::text[])`, [ds]);
        return kq.rowCount ?? 0;
      })) as RedisClient['del'],
    incr: ((khoa: string) =>
      chay(async () => {
        const kq = await layPool().query<{ gia_tri: string }>(
          `INSERT INTO kho_tam (khoa, gia_tri, het_han)
           VALUES ($1, '1', NULL)
           ON CONFLICT (khoa) DO UPDATE SET
             gia_tri = CASE
               WHEN kho_tam.het_han IS NOT NULL AND kho_tam.het_han <= NOW() THEN '1'
               ELSE (kho_tam.gia_tri::int + 1)::text
             END,
             het_han = CASE
               WHEN kho_tam.het_han IS NOT NULL AND kho_tam.het_han <= NOW() THEN NULL
               ELSE kho_tam.het_han
             END
           RETURNING gia_tri`,
          [khoa],
        );
        return Number(kq.rows[0].gia_tri);
      })) as RedisClient['incr'],
    expire: ((khoa: string, giay: number) =>
      chay(async () => {
        const kq = await layPool().query(
          `UPDATE kho_tam SET het_han = NOW() + ($2::int * INTERVAL '1 second')
           WHERE khoa = $1 AND (het_han IS NULL OR het_han > NOW())`,
          [khoa, giay],
        );
        return (kq.rowCount ?? 0) > 0 ? 1 : 0;
      })) as RedisClient['expire'],
    exists: ((khoa: string | string[]) =>
      chay(async () => {
        const ds = Array.isArray(khoa) ? khoa : [khoa];
        if (ds.length === 0) return 0;
        const kq = await layPool().query<{ c: string }>(
          `SELECT COUNT(*)::text AS c FROM kho_tam WHERE khoa = ANY($1::text[]) AND (het_han IS NULL OR het_han > NOW())`,
          [ds],
        );
        return Number(kq.rows[0]?.c ?? '0');
      })) as RedisClient['exists'],
    ttl: ((khoa: string) =>
      chay(async () => {
        const kq = await layPool().query<{ s: number | null; con: boolean }>(
          `SELECT CASE WHEN het_han IS NULL THEN NULL ELSE FLOOR(EXTRACT(EPOCH FROM (het_han - NOW())))::int END AS s,
                  (het_han IS NULL OR het_han > NOW()) AS con
           FROM kho_tam WHERE khoa = $1`,
          [khoa],
        );
        if (kq.rows.length === 0 || !kq.rows[0].con) return -2;
        return kq.rows[0].s === null ? -1 : Math.max(0, kq.rows[0].s);
      })) as RedisClient['ttl'],
    ping: (() =>
      chay(async () => {
        await layPool().query('SELECT 1');
        return 'PONG';
      })) as RedisClient['ping'],
    // SMS giả chỉ dùng trên máy dev có Redis; trên Workers /dev/sms trả 404 nên 3 hàm list để tối giản an toàn
    lPush: (async () => 0) as unknown as RedisClient['lPush'],
    lTrim: (async () => 'OK') as unknown as RedisClient['lTrim'],
    lRange: (async () => []) as unknown as RedisClient['lRange'],
  };
}

/** Mở 1 kết nối Redis thật; quá `choToiDa` mili-giây chưa xong thì báo LoiRedis. */
export async function noiRedis(url: string, choToiDa = 2000): Promise<RedisClient> {
  const client = taoClient(url, choToiDa);
  client.on('error', (loi: Error) => console.error('[redis]', loi.message));

  let hen: ReturnType<typeof setTimeout> | undefined;
  const hetGio = new Promise<never>((_, reject) => {
    hen = setTimeout(() => reject(new LoiRedis(`Redis không phản hồi sau ${choToiDa} ms`)), choToiDa);
  });
  try {
    await Promise.race([client.connect(), hetGio]);
    return client as unknown as RedisClient;
  } catch (loi) {
    client.destroy();
    throw loi instanceof LoiRedis ? loi : new LoiRedis(`Không nối được Redis: ${(loi as Error).message}`);
  } finally {
    clearTimeout(hen);
  }
}

const chung = globalThis as unknown as { redis?: Promise<RedisClient> };

/** Lấy kho tạm dùng chung: trên Workers → bảng kho_tam Postgres; máy thường/Docker → Redis thật. */
export async function layRedis(): Promise<RedisClient> {
  if (dangTrenWorkers()) return taoKhoTamPostgres();
  if (!chung.redis) {
    const url = process.env.REDIS_URL;
    if (!url) throw new Error('Thiếu REDIS_URL — chép dòng REDIS_URL trong .env.example sang .env');
    chung.redis = noiRedis(url).catch((loi) => {
      chung.redis = undefined;
      throw loi;
    });
  }
  const client = await chung.redis;
  if (!client.isReady) throw new LoiRedis('Redis đang mất kết nối');
  return client;
}

/** Đóng kết nối (test gọi ở cuối để vitest thoát được) */
export async function dongRedis(): Promise<void> {
  const p = chung.redis;
  chung.redis = undefined;
  if (p) (await p.catch(() => undefined))?.destroy();
}
