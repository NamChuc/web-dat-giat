/**
 * lib/ip-khach.ts — lấy IP của khách khi app đứng SAU nginx (bài 5, PR C). Tầng 2: anh đọc hiểu để kiểm.
 *
 * Vì sao cần: qua nginx, app chỉ thấy kết nối từ chính nginx (IP container Docker), không thấy máy khách.
 * nginx ghi IP khách vào header trước khi chuyển tiếp (xem nginx/nginx.conf: X-Real-IP, X-Forwarded-For).
 *
 * KHÔNG tin phần đầu X-Forwarded-For: khách tự gửi "X-Forwarded-For: 1.2.3.4" thì nginx chỉ NỐI THÊM
 * IP thật vào CUỐI ("1.2.3.4, <ip thật>") → đầu chuỗi là chữ khách tự bịa (lỗi cài sẵn PR #23, anh bắt 11/12).
 * Thứ tự tin:
 *   1. X-Real-IP — nginx GHI ĐÈ bằng $remote_addr (IP kết nối thật), khách không giả được.
 *   2. Phần CUỐI X-Forwarded-For — do trạm gần app nhất (nginx) ghi.
 * Không có header nào (chạy thẳng npm run dev, không qua nginx) → trả null.
 */
export function ipKhach(headers: Headers): string | null {
  // Bài 10 (W10): trên Cloudflare Workers, Cloudflare luôn ghi đè CF-Connecting-IP bằng IP thật.
  const ipCf = headers.get('cf-connecting-ip')?.trim();
  if (ipCf) return ipCf;
  const ipThat = headers.get('x-real-ip')?.trim();
  if (ipThat) return ipThat;
  const chuoi = headers.get('x-forwarded-for');
  if (chuoi) {
    const ip = chuoi.split(',').at(-1)?.trim();
    if (ip) return ip;
  }
  return null;
}
