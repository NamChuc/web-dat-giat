/**
 * lib/phien.ts — PHIÊN đăng nhập lưu trong Redis (bài 4, PR B). ANH VIẾT phần TODO b3 (tầng 1).
 *
 * Phiên là gì: đăng nhập đúng → máy chủ tạo 1 mã ngẫu nhiên (idPhien), ghi vào Redis "phien:<idPhien> → id nhân viên",
 * rồi đưa idPhien cho trình duyệt giữ trong cookie. Mỗi lần trình duyệt gửi cookie lên, máy chủ tra Redis xem là ai.
 * Cookie KHÔNG chứa thông tin gì → xóa khóa trong Redis là phiên chết ngay (ca Q6), dù cookie vẫn còn.
 *
 * Lệnh Redis cần dùng (client trả về từ `await layRedis()`):
 *   r.set(khoa, giaTri, { EX: soGiay })   ghi + hẹn giờ tự xóa
 *   r.get(khoa)                            đọc → chuỗi hoặc null (không có / đã hết hạn)
 *   r.del(khoa)                            xóa
 * Thử tay: docker compose exec redis redis-cli  → KEYS phien:*  · TTL phien:<id>  · GET phien:<id>
 *
 * Ca thử: lib/phien.test.ts (P1–P3) — chạy: npx vitest run lib/phien.test.ts
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { randomBytes } from 'node:crypto';
 * import { layRedis } from '@/lib/redis';
 */

/** Tên cookie giữ idPhien */
export const TEN_COOKIE = 'phien';
/** Hạn phiên: 8 giờ = 1 ca làm (giây) */
export const HAN_PHIEN_GIAY = 8 * 60 * 60;

/** Khóa Redis của 1 phiên: phien:<idPhien> */
export function khoaPhien(idPhien: string): string {
  return `phien:${idPhien}`;
}

/** Tạo phiên mới cho nhân viên → trả idPhien (để đặt vào cookie). */
export async function taoPhien(nhanVienId: number): Promise<string> {
  // TODO b3a: idPhien = randomBytes(32).toString('base64url')  — 32 byte ngẫu nhiên = không đoán được
  // TODO b3b: ghi Redis khoaPhien(idPhien) → String(nhanVienId), hạn HAN_PHIEN_GIAY
  // TODO b3c: trả idPhien
  throw new Error(`Chưa viết — TODO b3 (taoPhien ${nhanVienId})`);
}

/** Đọc phiên → id nhân viên, hoặc null nếu không có / đã hết hạn / bị xóa. */
export async function docPhien(idPhien: string): Promise<number | null> {
  // TODO b3d: đọc Redis khoaPhien(idPhien); null → trả null; có → Number(...)
  throw new Error(`Chưa viết — TODO b3 (docPhien ${idPhien.length})`);
}

/** Xóa phiên (đăng xuất). Phiên không có cũng không sao. */
export async function xoaPhien(idPhien: string): Promise<void> {
  // TODO b3e: xóa khoaPhien(idPhien) trong Redis
  throw new Error(`Chưa viết — TODO b3 (xoaPhien ${idPhien.length})`);
}
