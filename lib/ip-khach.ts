/**
 * lib/ip-khach.ts — lấy IP của khách khi app đứng SAU nginx (bài 5, PR C). Tầng 2: anh đọc hiểu để kiểm.
 *
 * Vì sao cần: qua nginx, app chỉ thấy kết nối từ chính nginx (IP container Docker), không thấy máy khách.
 * nginx ghi IP khách vào header trước khi chuyển tiếp (xem nginx/nginx.conf: X-Real-IP, X-Forwarded-For).
 *
 * X-Forwarded-For có dạng "ip1, ip2, ip3": mỗi trạm trung gian nối thêm IP nó nhìn thấy vào CUỐI chuỗi.
 * Không có header nào (chạy thẳng npm run dev, không qua nginx) → trả null.
 */
export function ipKhach(headers: Headers): string | null {
  const chuoi = headers.get('x-forwarded-for');
  if (chuoi) {
    // Lấy IP đầu chuỗi = máy đầu tiên gửi request
    const ip = chuoi.split(',')[0].trim();
    if (ip) return ip;
  }
  return headers.get('x-real-ip')?.trim() || null;
}
