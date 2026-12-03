/**
 * lib/tien.ts — đổi một số tiền (đồng) thành chữ để hiện lên web.
 *
 * Dùng ở: trang chủ (bảng giá), bài 2 (tạm tính trong form đặt).
 * Ví dụ: ghiTien(30000) → "30.000₫"
 *
 * Vì sao KHÔNG dùng Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })?
 *   → Nó ra "30.000 ₫" với một dấu cách ĐẶC BIỆT (U+00A0) trước ₫, nhìn giống nhưng
 *     so từng ký tự với "30.000₫" thì khác → test trượt, và mỗi trình duyệt có thể ra hơi khác.
 *   Tự chèn dấu chấm thì kết quả luôn giống nhau ở mọi máy.
 */
export function ghiTien(so: number): string {
  // Chặn dữ liệu sai NGAY ĐẦU HÀM (guard clause):
  //  - Number.isInteger: tiền đồng không có số lẻ (1.5 → lỗi), NaN cũng bị chặn
  //  - so < 0: không có giá âm
  if (!Number.isInteger(so) || so < 0) {
    throw new Error(`Số tiền không hợp lệ: ${so}`);
  }

  // Chèn dấu chấm mỗi 3 chữ số, đếm từ phải sang:
  //  \B            = vị trí nằm GIỮA hai chữ số (không phải đầu chuỗi)
  //  (?=(\d{3})+   = phía sau còn đúng 3, 6, 9… chữ số
  //  (?!\d))       = …và sau đó hết số
  //  "1250000" → "1.250.000"
  const coDauCham = String(so).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${coDauCham}₫`;
}
