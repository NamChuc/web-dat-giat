/**
 * lib/trang-thai.ts — LUẬT CHUYỂN TRẠNG THÁI ĐƠN (bài 4, PR C). Tầng 2: em viết, anh đọc để kiểm.
 *
 * Đơn đi một chiều theo đúng thứ tự công việc ở tiệm:
 *   moi → da-nhan → dang-giat → dang-giao → xong
 * Được hủy (huy) chỉ khi đồ CHƯA vào máy giặt (đang moi hoặc da-nhan).
 * xong và huy là trạng thái CUỐI: không đi tiếp đâu được nữa.
 *
 * Vì sao viết thành BẢNG (BUOC_TIEP) thay vì chuỗi if: muốn thêm/bớt 1 bước thì sửa đúng 1 dòng,
 * và cả API (chặn sai luật) lẫn trang quản trị (hiện nút nào) cùng đọc 1 bảng → không bao giờ lệch nhau.
 * Ca thử: lib/trang-thai.test.ts (T1).
 */

/** Đủ 6 trạng thái, đúng thứ tự hiện trên trang quản trị. Giá trị này lưu thẳng vào cột don_hang.trang_thai. */
export const TRANG_THAI = ['moi', 'da-nhan', 'dang-giat', 'dang-giao', 'xong', 'huy'] as const;
export type TrangThai = (typeof TRANG_THAI)[number];

/** Chữ hiện cho nhân viên xem */
export const TEN_TRANG_THAI: Record<TrangThai, string> = {
  moi: 'Mới',
  'da-nhan': 'Đã nhận đồ',
  'dang-giat': 'Đang giặt',
  'dang-giao': 'Đang giao',
  xong: 'Xong',
  huy: 'Đã hủy',
};

/** Từ mỗi trạng thái được đi tới đâu. Mảng rỗng = trạng thái cuối. */
const BUOC_TIEP: Record<TrangThai, readonly TrangThai[]> = {
  moi: ['da-nhan', 'huy'],
  'da-nhan': ['dang-giat', 'huy'],
  'dang-giat': ['dang-giao'],
  'dang-giao': ['xong'],
  xong: [],
  huy: [],
};

/** Chuỗi bất kỳ (từ URL, từ body JSON) có phải 1 trong 6 trạng thái không. Dùng để chặn rác trước khi đụng DB. */
export function laTrangThai(x: unknown): x is TrangThai {
  return typeof x === 'string' && (TRANG_THAI as readonly string[]).includes(x);
}

/** Các trạng thái được đổi sang từ `tu` (trang quản trị dùng để vẽ nút) */
export function buocTiep(tu: TrangThai): readonly TrangThai[] {
  return BUOC_TIEP[tu];
}

/** Đổi từ `tu` sang `den` có đúng luật không. Đổi sang chính nó (moi → moi) = sai: không có gì để đổi. */
export function duocChuyen(tu: TrangThai, den: TrangThai): boolean {
  return BUOC_TIEP[tu].includes(den);
}
