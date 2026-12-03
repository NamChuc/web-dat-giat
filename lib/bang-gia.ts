/**
 * lib/bang-gia.ts — NGUỒN DUY NHẤT của giá (giá thử, chưa phải giá thật).
 *
 * Trang chủ đọc từ đây để hiện bảng giá; bài 2 (form đặt) cũng đọc từ đây để tính tiền.
 * → Muốn đổi giá: chỉ sửa file này. Không gõ số giá ở chỗ nào khác.
 *
 * Khu vực ghi theo tên quận CŨ cho khách dễ hiểu (TP.HCM bỏ cấp quận từ 01/07/2025);
 * ô nhập địa chỉ ở bài 2 sẽ phải xử lý chuyện này.
 */

/** Một gói giặt, ví dụ "Hỏa tốc 4 giờ, 45.000₫/kg" */
export type GoiGiat = {
  ma: string; // mã viết liền không dấu, dùng trong code/URL
  ten: string; // tên hiện cho khách
  soGio: number; // giặt xong trong bao nhiêu giờ
  giaMotKg: number; // đồng / kg
};

/** Một mức phí giao, áp cho danh sách khu vực đi kèm */
export type MucPhiGiao = {
  ten: string;
  phi: number; // đồng / lượt
  khuVuc: string[];
};

export const BANG_GIA = {
  // Sắp theo số giờ GIẢM DẦN: trang chủ hiện đúng thứ tự này
  goi: [
    { ma: 'giat-chan', ten: 'Giặt chăn', soGio: 48, giaMotKg: 40_000 },
    { ma: 'tieu-chuan', ten: 'Tiêu chuẩn', soGio: 24, giaMotKg: 25_000 },
    { ma: 'hoa-toc', ten: 'Hỏa tốc', soGio: 4, giaMotKg: 45_000 },
    { ma: 'uu-tien', ten: 'Ưu tiên', soGio: 2, giaMotKg: 120_000 },
  ],
  giatRiengDoTrang: 70_000, // cộng thêm 1 lần mỗi đơn
  donToiThieuKg: 5,
  phiGiao: [
    { ten: 'Gần', phi: 15_000, khuVuc: ['Quận 1', 'Quận 3', 'Quận 4', 'Quận 5'] },
    {
      ten: 'Xa',
      phi: 35_000,
      khuVuc: [
        'Quận 6', 'Quận 7', 'Quận 8', 'Quận 10', 'Quận 11', 'Quận 12',
        'Bình Chánh', 'Bình Tân', 'Bình Thạnh', 'Cần Giờ', 'Củ Chi', 'Gò Vấp',
        'Hóc Môn', 'Nhà Bè', 'Phú Nhuận', 'Tân Bình', 'Tân Phú', 'Thủ Đức',
      ],
    },
  ],
} satisfies {
  // "satisfies": TypeScript kiểm dữ liệu đúng khuôn, gõ thiếu/sai trường là báo đỏ ngay
  goi: GoiGiat[];
  giatRiengDoTrang: number;
  donToiThieuKg: number;
  phiGiao: MucPhiGiao[];
};
