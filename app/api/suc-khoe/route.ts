/**
 * app/api/suc-khoe/route.ts — "bản app này còn sống không?" (bài 6, tầng 3).
 *
 * Ai gọi:
 *   - HAProxy: kiểm sức khỏe CHỦ ĐỘNG, vài giây hỏi 1 lần; không trả 200 → loại bản đó (ca L3, L4).
 *   - Docker healthcheck trong compose.yaml → `docker compose ps` hiện (healthy).
 *   - Ca thử đếm request rơi vào bản nào qua header X-Ban-App (ca L2, L9, L10).
 * Trả: { ban: "app1", ip: "<IP khách mà app nhìn thấy>" } — ip là IP của CHÍNH người gọi (ca L6).
 *
 * Cố ý KHÔNG hỏi DB/Redis ở đây: DB chết thì CẢ 2 bản cùng báo ốm → HAProxy loại hết → khách
 * chỉ thấy 503 của HAProxy, trong khi trang chủ/bảng giá (không cần DB) lẽ ra vẫn xem được.
 */
import { ipKhach } from '@/lib/ip-khach';

export function GET(request: Request): Response {
  // TEN_BAN đặt trong compose.yaml (app1, app2…); chạy npm run dev thì không có → "dev"
  const ban = process.env.TEN_BAN ?? 'dev';
  return Response.json(
    { ban, ip: ipKhach(request.headers) },
    // no-store: không cho nginx/trình duyệt giữ bản cũ, nếu không ca đếm L2 sẽ đếm sai
    { headers: { 'X-Ban-App': ban, 'Cache-Control': 'no-store' } },
  );
}
