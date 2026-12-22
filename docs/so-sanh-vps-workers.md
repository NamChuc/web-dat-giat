# So sánh triển khai: VPS + Docker (Bài 8/9) ↔ Cloudflare Workers (Bài 10)

Đo thực tế ngày 22/12/2026 từ máy tại Việt Nam (10 lần `curl -w "%{time_total}"` vào trang chủ `/` sau 1 lần làm ấm).

## 1. Số đo thời gian phản hồi trang chủ (`/`)
| Môi trường | 10 lần đo (ms) | Tóm tắt |
|---|---|---|
| **Cloudflare Workers** (`web-dat-giat.namchuc164.workers.dev`, qua mạng thật + HTTPS) | 572.8, 249.6, 265.0, 917.2, 646.0, 701.5, 960.9, 260.9, 496.4, 1090.9 | nhỏ nhất 249.6 ms · trung vị 609.4 ms · lớn nhất 1090.9 ms |
| **Next.js standalone local** (`127.0.0.1:3099`, cùng app chạy kiểu VPS — chưa cộng độ trễ mạng Internet tới VPS) | 3.1, 2.7, 2.5, 3.0, 2.5, 2.3, 2.5, 2.8, 2.8, 2.0 | nhỏ nhất 2.0 ms · trung vị 2.6 ms · lớn nhất 3.1 ms |

> Ghi chú: bản local chạy trên cùng máy nên độ trễ mạng ~0 ms; nếu đặt trên VPS Singapore thực tế (như AWS Bài 9), mỗi request qua HTTPS từ VN sẽ cộng thêm khoảng 35–60 ms RTT mạng.

## 2. Được và mất khi chuyển sang Cloudflare Workers (gói Free)
| Tiêu chí | VPS + Docker (Bài 8/9) | Cloudflare Workers + Neon (Bài 10) |
|---|---|---|
| **Chi phí học / dự án nhỏ** | ~5–15 USD/tháng (EC2/Lightsail), dễ phát sinh phí nếu quên tắt | **0 USD** (Workers Free 100.000 req/ngày · Neon Free 100 CU-hrs/tháng · Hyperdrive 100.000 truy vấn/ngày) |
| **Hạ tầng phải tự lo** | Tự cài Docker, nginx/Traefik, HAProxy, HTTPS, `ufw`, `fail2ban`, `systemd`, `pg_dump`, giám sát | Cloudflare tự lo HTTPS, chia tải toàn cầu, chống DDoS tầng mạng, tự bật lại khi có traffic |
| **Giới hạn & ràng buộc** | Tự do: SSH, chạy nền, Redis thật, giữ kết nối TCP lâu, không giới hạn 10 ms CPU | Gói nén ≤ 3 MiB (đang dùng ~1,53 MiB), CPU 10 ms/req (Free), không SSH, không tiến trình nền, không giữ TCP (phải qua Hyperdrive + thay Redis) |
| **Độ tương thích thư viện** | 100% Node.js chuẩn (dùng thẳng `proxy.ts`, `pg`, `redis`) | Phải né lỗi runtime workerd (vd `proxy.ts` → `middleware.ts`, tắt `cacheComponents`, tách bí mật sang Secrets/Hyperdrive) |

## 3. Khi nào chọn cái nào (cho dự án thật 2–3 người)?
- **Chọn Cloudflare Workers + Postgres mây (Neon/Supabase)** khi: web MVP/vừa phải, ít người vận hành (không có DevOps riêng), muốn 0 đồng khởi điểm, traffic lúc ít lúc tăng đột biến, không cần tác vụ chạy nền nặng hàng phút.
- **Chọn VPS + Docker (Bài 8/9)** khi: cần toàn quyền hệ điều hành (chạy AI/OCR local, cron nặng, WebSocket/TCP dài, Redis tốc độ cực cao), hoặc cần dùng 100% hệ sinh thái Node.js mà không muốn xử lý khác biệt runtime serverless.
