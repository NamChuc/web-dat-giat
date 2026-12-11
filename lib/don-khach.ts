/**
 * lib/don-khach.ts — "hợp đồng" giữa giao diện khách (PR A) và API của anh (PR B), bài 5.
 * PR A chỉ có KIỂU dữ liệu + hằng số; PR B anh thêm hàm SQL vào file này.
 *
 * 3 API PR B phải làm đúng hình dạng dưới đây (giao diện /dat-hang và /don-cua-toi đã gọi sẵn):
 *   POST /api/otp/gui        body { sdt }        → 200 { ok: true } · 400 { loi } · 429 { loi: CAU_GUI_QUA_NHIEU } · 503
 *   POST /api/otp/xac-nhan   body { sdt, ma }    → 200 { ok: true } + cookie phien-khach (đơn cho-xac-thuc ≤ 30 phút của sdt → moi)
 *                                                  · 400 { loi: cauBaoKiem(...) } · 503
 *   GET  /api/khach/don                          → 200 DanhSachDonKhach · 401 { loi } (không có / hết phiên khách)
 * sdt gửi lên luôn ở dạng E.164 (giao diện đã chuanHoaSdt), API vẫn phải chuẩn hóa lại (không tin trình duyệt).
 *
 * ── PR B (ANH VIẾT, tầng 1) — 4 hàm cuối file, làm theo thứ tự f1 → f2 → d2 → d1 ──
 * Ca thử dùng các hàm này: app/api/otp/xac-nhan/route.test.ts, app/api/khach/don/route.test.ts
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { randomBytes } from 'node:crypto';
 * import { layPool } from '@/db/ket-noi';
 * import { layRedis } from '@/lib/redis';
 * import { maDon } from '@/lib/don-quan-tri';   // 12 → 'GM-000012'
 */

import { randomBytes } from 'node:crypto';
import { layPool } from '@/db/ket-noi';
import { layRedis } from '@/lib/redis';
import { maDon } from '@/lib/don-quan-tri';   // 12 → 'GM-000012'
import type { TrangThai } from '@/lib/trang-thai';

/** Cookie phiên khách — TÁCH với cookie `phien` của nhân viên (ca O10) */
export const TEN_COOKIE_KHACH = 'phien-khach';
/** Phiên khách 30 phút (Q2A) */
export const HAN_PHIEN_KHACH_GIAY = 30 * 60;
/** Đơn cho-xac-thuc quá 30 phút coi như hủy (ca O7) */
export const HAN_CHO_XAC_THUC_PHUT = 30;

export type DonKhach = {
  maDon: string; // 'GM-000012'
  maGoi: string;
  kgTinh: number;
  tong: number;
  trangThai: TrangThai;
  taoLuc: string; // ISO — JSON không có kiểu Date
  gioNhan: string;
  gioGiao: string;
};

export type DanhSachDonKhach = { sdt: string; don: DonKhach[] };

/** Khóa Redis của 1 phiên khách: phien-khach:<idPhien> → sdt (E.164). Khác tiền tố `phien:` của nhân viên (ca O10). */
export function khoaPhienKhach(idPhien: string): string {
  return `phien-khach:${idPhien}`;
}

/** Tạo phiên khách sau khi nhập đúng OTP → trả idPhien (để đặt vào cookie TEN_COOKIE_KHACH). */
export async function taoPhienKhach(sdt: string): Promise<string> {
  // TODO f1a: idPhien = 32 byte ngẫu nhiên dạng base64url — y như taoPhien anh viết ở lib/phien.ts (bài 4)
  const idPhien = randomBytes(32).toString('base64url');
  // TODO f1b: ghi Redis khoaPhienKhach(idPhien) → sdt, hạn HAN_PHIEN_KHACH_GIAY
  await (await layRedis()).set(khoaPhienKhach(idPhien), sdt, { EX: HAN_PHIEN_KHACH_GIAY });
  // TODO f1c: trả idPhien
  return idPhien;
}

/** Đọc phiên khách → sdt, hoặc null nếu không có / hết 30 phút / bị xóa (ca O11). */
export async function docPhienKhach(idPhien: string): Promise<string | null> {
  // TODO f2: đọc Redis khoaPhienKhach(idPhien) → trả chuỗi đọc được (Redis trả null khi không có)
  return await (await layRedis()).get(khoaPhienKhach(idPhien));
}

/**
 * Khách nhập đúng OTP → đơn ĐANG CHỜ của sdt chuyển sang 'moi' (nhân viên bắt đầu thấy ở /quan-tri).
 * Trả số đơn vừa đổi (test đọc số này).
 */
export async function xacNhanDonCho(sdt: string): Promise<number> {
  // TODO d2a: 1 câu UPDATE don_hang: SET trang_thai = 'moi'
  //           WHERE sdt = $1 AND trang_thai = 'cho-xac-thuc'
  //             AND tao_luc > now() - <30 phút>   ← đơn quá 30 phút KHÔNG được cứu (ca O7)
  //           Cách viết "30 phút" trong Postgres: interval '30 minutes', hoặc truyền số phút làm tham số:
  //             now() - make_interval(mins => $2)   với $2 = HAN_CHO_XAC_THUC_PHUT
  //           Giá trị từ ngoài vào đi qua $1, $2 — KHÔNG ghép chuỗi (giống lib/don-quan-tri.ts)
  const kq = await layPool().query(
    `UPDATE don_hang SET trang_thai = 'moi'
     WHERE sdt = $1 AND trang_thai = 'cho-xac-thuc' AND tao_luc > now() - interval '30 minutes'
     RETURNING *`,
    [sdt]
  );
  // TODO d2b: trả kq.rowCount ?? 0
  return kq.rowCount ?? 0;
}

/**
 * Danh sách đơn của 1 khách cho trang /don-cua-toi — MỚI NHẤT LÊN TRƯỚC (ca O8).
 * Chỉ đơn của đúng sdt này (không thấy đơn khách khác). Bỏ đơn cho-xac-thuc đã quá 30 phút (ca O7).
 * Đơn cho-xac-thuc còn trong 30 phút vẫn hiện (trạng thái "Chờ OTP").
 */
export async function layDonCuaKhach(sdt: string): Promise<DonKhach[]> {
  // TODO d1a: SELECT id, ma_goi, kg_tinh, tong, trang_thai, tao_luc, gio_nhan, gio_giao FROM don_hang
  //           WHERE sdt = $1
  //             AND NOT (trang_thai = 'cho-xac-thuc' AND tao_luc <= now() - <30 phút>)
  //           ORDER BY tao_luc DESC, id DESC      ← thêm id để 2 đơn cùng giây vẫn đúng thứ tự
  //           LIMIT 50
  // TODO d1b: đổi mỗi dòng (tên cột snake_case) sang DonKhach (camelCase):
  //           maDon: maDon(r.id) · taoLuc / gioNhan / gioGiao: Postgres trả Date → .toISOString()
  const kq = await layPool().query(
    `SELECT id, ma_goi, kg_tinh, tong, trang_thai, tao_luc, gio_nhan, gio_giao FROM don_hang
     WHERE sdt = $1
       AND NOT (trang_thai = 'cho-xac-thuc' AND tao_luc <= now() - interval '30 minutes')
     ORDER BY tao_luc DESC, id DESC
     LIMIT 50`,
    [sdt]
  );
  return kq.rows.map((r) => ({
    maDon: maDon(r.id),
    taoLuc: r.tao_luc.toISOString(),
    gioNhan: r.gio_nhan?.toISOString(),
    gioGiao: r.gio_giao?.toISOString(),
    maGoi: r.ma_goi,
    kgTinh: r.kg_tinh,
    tong: r.tong,
    trangThai: r.trang_thai,
  }));
}
  

/** Khách bấm "Thoát / đổi SĐT" (bài 5b, ca G4): xóa phiên trong Redis. Không có khóa → không lỗi. */
export async function xoaPhienKhach(idPhien: string): Promise<void> {
  await (await layRedis()).del(khoaPhienKhach(idPhien));
}
