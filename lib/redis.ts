/**
 * lib/redis.ts — mở kết nối tới Redis, dùng chung cho cả app (giống db/ket-noi.ts cho Postgres).
 *
 * Vì sao phải cẩn thận:
 * - Thư viện `redis` mặc định GIỮ LỆNH LẠI chờ khi mất kết nối → Redis tắt thì request treo mãi.
 *   Tắt hàng chờ (disableOfflineQueue) + hẹn giờ → lỗi NGAY, API trả 503 (ca Q12).
 * - Client phát sự kiện 'error' mỗi lần mất kết nối; KHÔNG có ai nghe thì Node làm sập cả app.
 * - Tạo LƯỜI (lần đầu gọi mới nối) để `npm run build` không cần Redis đang chạy.
 */
import { createClient } from 'redis';

function taoClient(url: string, choToiDa: number) {
  return createClient({
    url,
    disableOfflineQueue: true,
    socket: { connectTimeout: choToiDa, reconnectStrategy: (lan) => Math.min(lan * 200, 2000) },
  });
}

/** Kiểu của client (lấy theo hàm tạo ở trên cho khớp đúng tùy chọn) */
export type RedisClient = ReturnType<typeof taoClient>;

/** Redis tắt / không nối được. Route bắt lỗi này để trả 503. */
export class LoiRedis extends Error {}

/** Mở 1 kết nối mới; quá `choToiDa` mili-giây chưa xong thì báo LoiRedis. */
export async function noiRedis(url: string, choToiDa = 2000): Promise<RedisClient> {
  const client = taoClient(url, choToiDa);
  client.on('error', (loi: Error) => console.error('[redis]', loi.message));

  let hen: ReturnType<typeof setTimeout> | undefined;
  const hetGio = new Promise<never>((_, reject) => {
    hen = setTimeout(() => reject(new LoiRedis(`Redis không phản hồi sau ${choToiDa} ms`)), choToiDa);
  });
  try {
    await Promise.race([client.connect(), hetGio]);
    return client;
  } catch (loi) {
    client.destroy();
    throw loi instanceof LoiRedis ? loi : new LoiRedis(`Không nối được Redis: ${(loi as Error).message}`);
  } finally {
    clearTimeout(hen);
  }
}

// Giữ trên globalThis: lúc `npm run dev` sửa code, Next nạp lại file → không mở thêm kết nối mới mỗi lần
const chung = globalThis as unknown as { redis?: Promise<RedisClient> };

/** Lấy kết nối dùng chung. Redis đang mất kết nối → ném LoiRedis ngay, không chờ. */
export async function layRedis(): Promise<RedisClient> {
  if (!chung.redis) {
    const url = process.env.REDIS_URL;
    if (!url) throw new Error('Thiếu REDIS_URL — chép dòng REDIS_URL trong .env.example sang .env');
    chung.redis = noiRedis(url).catch((loi) => {
      chung.redis = undefined; // lần sau thử nối lại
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
