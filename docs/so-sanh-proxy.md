# So sánh nginx · HAProxy · Traefik (bài 6, ca L11)

Cùng một việc trong repo này: **nhận https ở localhost → chia request cho app1, app2 → bỏ bản hỏng**.
Số đo lấy trên máy dev ngày 14/12/2026 (WSL + Docker Desktop), cấu hình đúng như trong repo.

| Tiêu chí | nginx (`nginx/nginx.conf`) | HAProxy (`haproxy/haproxy.cfg`) | Traefik (nhãn trong `compose.yaml` + `traefik/dong.yml`) |
|---|---|---|---|
| **Số dòng cấu hình** (bỏ dòng chú thích/trống) | Chia 2 bản: 4 dòng (`upstream app { server …; server …; }`) — nhưng bản miễn phí không kiểm sức khỏe chủ động | 24 dòng (gồm log + trang thống kê). Không làm https — nginx đứng trước làm | 19 dòng: 8 nhãn + 5 cờ khởi động + 6 dòng chứng chỉ. Có luôn https |
| **Tự nhận container mới** | Không: thêm bản = sửa `upstream` + nạp lại nginx | Không trong cấu hình này: thêm `server app3 …` + nạp lại. Docs có `server-template` + `resolvers` (nhận theo DNS) — bài này chưa thử | **Có**: bật app3 có nhãn → Traefik gửi tới app3 sau **7 giây** tính từ lệnh `up` (app3 healthy ở giây 6), Traefik không khởi động lại (ca L10) |
| **Kiểm sức khỏe chủ động** (tự hỏi app định kỳ) | Bản miễn phí: **không**, chỉ thụ động (`max_fails` mặc định 1, `fail_timeout` mặc định 10s). Chủ động (`health_check`) chỉ có ở bản trả phí | **Có**: `option httpchk` + `check inter 3s fall 2 rise 2` → tắt app2 thì chậm nhất 12 giây bị loại (ca L3) | **Có**: nhãn `loadbalancer.healthcheck.path/interval/timeout` → tắt app2, sau 8 giây 12/12 request chỉ vào app1, app3 |
| **Trang thống kê / bảng điều khiển** | Bản miễn phí chỉ có `stub_status` (vài con số tổng) | Có: `stats enable` → http://localhost:8404/thong-ke (từng bản UP/DOWN, số request) | Có: bảng điều khiển http://localhost:8081/dashboard/ (router, service, bản nào UP) |
| **Cách gắn chứng chỉ** | `ssl_certificate` + `ssl_certificate_key` trong khối `server` | Có (`bind … ssl crt …`), bài này không dùng vì nginx lo https | File động `traefik/dong.yml` (`tls.stores.default.defaultCertificate`) — chứng chỉ tự có KHÔNG khai được bằng nhãn. Đổi file là Traefik tự nạp |
| **Giới hạn request** | Có, đang dùng: `limit_req` 5 request/phút cho `/api/otp/` (bài 5) | Có (stick-table), bài này không dùng | Có (middleware `rateLimit`), bài này **không bật** → đường Traefik không chặn spam OTP |
| **Chia tải mặc định** | Vòng tròn | `balance roundrobin` (anh viết h6) | `wrr` (vòng tròn có trọng số). Đo 30 request sau khi thêm app3: app1 11 · app2 9 · app3 10 |

## Khi nào dùng cái nào (cho dự án 2–3 người)
- **nginx**: đã có sẵn, làm https + giới hạn request + phục vụ file tĩnh. Đủ cho 1–2 bản app cố định.
- **HAProxy**: chuyên chia tải, kiểm sức khỏe kỹ, trang thống kê chi tiết. Hợp khi số bản app cố định và cần biết rõ bản nào hỏng.
- **Traefik**: hợp khi app chạy trong Docker và số bản thay đổi thường (thêm/bớt container không sửa file). Đổi lại: Traefik phải đọc `docker.sock` (ai đọc được socket này là điều khiển được Docker).

## Nguồn (docs chính chủ)
- nginx upstream (max_fails, fail_timeout): https://nginx.org/en/docs/http/ngx_http_upstream_module.html
- nginx kiểm sức khỏe chủ động — ghi rõ "available as part of our commercial subscription": https://nginx.org/en/docs/http/ngx_http_upstream_hc_module.html
- nginx giới hạn request: https://nginx.org/en/docs/http/ngx_http_limit_req_module.html
- nginx stub_status: https://nginx.org/en/docs/http/ngx_http_stub_status_module.html
- HAProxy 3.2 (option httpchk, stats enable, server-template, resolvers, bind ssl crt, stick-table): https://docs.haproxy.org/3.2/configuration.html
- Traefik giới hạn request (middleware rateLimit): https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/ratelimit/
- Traefik nhãn Docker (traefik.enable, router, service, healthcheck): https://doc.traefik.io/traefik/reference/routing-configuration/other-providers/docker/
- Traefik Docker provider (exposedByDefault, watch): https://doc.traefik.io/traefik/reference/install-configuration/providers/docker/
- Traefik chia tải + kiểm sức khỏe (wrr mặc định): https://doc.traefik.io/traefik/reference/routing-configuration/http/load-balancing/service/
- Traefik chứng chỉ (chỉ khai qua file provider): https://doc.traefik.io/traefik/reference/routing-configuration/http/tls/tls-certificates/
- Traefik bảng điều khiển (api.insecure): https://doc.traefik.io/traefik/reference/install-configuration/api-dashboard/
