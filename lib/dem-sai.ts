/**
 * lib/dem-sai.ts — chặn đoán mật khẩu: đếm số lần nhập sai trong Redis (bài 4, PR B). ANH VIẾT phần TODO b4 (tầng 1).
 *
 * Luật (ca Q11): sai SO_LAN_TOI_DA (5) lần trong KHOA_GIAY (15 phút) → khóa tên đó tới khi khóa đếm hết hạn,
 * kể cả khi lần sau nhập ĐÚNG. Đăng nhập đúng (lúc chưa bị khóa) → xóa bộ đếm.
 *
 * Lệnh Redis cần dùng:
 *   r.incr(khoa)              cộng 1, trả số mới (khóa chưa có thì coi như 0 → trả 1)
 *   r.expire(khoa, soGiay)    hẹn giờ tự xóa
 *   r.get(khoa) · r.del(khoa)
 * Gợi ý: chỉ hẹn giờ khi incr trả 1 (lần sai ĐẦU TIÊN) → 15 phút tính từ lần sai đầu, không bị kéo dài mãi.
 *
 * Ca thử: lib/dem-sai.test.ts (S1–S3) — chạy: npx vitest run lib/dem-sai.test.ts
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { layRedis } from '@/lib/redis';
 */
import { layRedis } from '@/lib/redis';

export const SO_LAN_TOI_DA = 5;
export const KHOA_GIAY = 15 * 60;

/** Khóa Redis đếm sai của 1 tên đăng nhập: sai:<ten> */
export function khoaSai(tenDangNhap: string): string {
  return `sai:${tenDangNhap}`;
}

/** Tên này đang bị khóa chưa (đã sai ≥ SO_LAN_TOI_DA lần)? */
export async function biKhoa(tenDangNhap: string): Promise<boolean> {
  // TODO b4a: đọc khoaSai(ten) → Number(... ?? 0) >= SO_LAN_TOI_DA
  const redis = await layRedis();
  const soLan = Number(await redis.get(khoaSai(tenDangNhap)) ?? '0');
  return soLan >= SO_LAN_TOI_DA;
}

/** Ghi thêm 1 lần sai. */
export async function ghiSai(tenDangNhap: string): Promise<void> {
  // TODO b4b: soLan = incr(khoaSai(ten)); soLan === 1 → expire(khoaSai(ten), KHOA_GIAY)
  const redis = await layRedis();
  const soLan = Number(await redis.incr(khoaSai(tenDangNhap)));
  if (soLan === 1) {
    await redis.expire(khoaSai(tenDangNhap), KHOA_GIAY);
  }
}

/** Xóa bộ đếm (đăng nhập đúng). */
export async function xoaSai(tenDangNhap: string): Promise<void> {
  // TODO b4c: del(khoaSai(ten))
  const redis = await layRedis();
  await redis.del(khoaSai(tenDangNhap));
}
