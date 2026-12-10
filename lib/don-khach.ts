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
 */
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
