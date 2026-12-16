#Web đặt giặt (bài học)

## Chạy qua HTTPS bằng nginx (bài 5)

Trình duyệt → nginx (Docker, cổng 80/443) → app (`npm run dev`, cổng 3000). Cấu hình: `nginx/nginx.conf`.

**Một lần trên máy (PowerShell Windows, không phải Ubuntu):** tạo chứng chỉ mà Chrome tin.
```powershell
winget install FiloSottile.mkcert
mkcert -install        # Windows hỏi "Install this certificate?" → Yes
mkcert -cert-file \\wsl.localhost\Ubuntu\home\<tên-anh>\code\web-dat-giat\nginx\certs\localhost.pem `
       -key-file  \\wsl.localhost\Ubuntu\home\<tên-anh>\code\web-dat-giat\nginx\certs\localhost-key.pem `
       localhost 127.0.0.1 ::1
```

**Mỗi lần chạy (Ubuntu):**
```bash
docker compose --profile https up -d   # db + redis + nginx
npm run dev:nginx                      # cửa sổ khác (app nghe 0.0.0.0 để nginx trong Docker gọi tới)
bash scripts/kiem-nginx.sh             # ca H2–H5
```
Mở `https://localhost` → có ổ khóa, không cảnh báo (H1).

## Chạy 2 bản app (bài 6)

Trình duyệt → nginx (443) → HAProxy (`haproxy/haproxy.cfg`) → app1 | app2 (image build từ `Dockerfile`, bản production).
Dùng để học chia tải; code hằng ngày vẫn dùng đường bài 5 ở trên.

```bash
docker compose --profile https down                  # tắt nginx bài 5 trước (cùng cổng 443)
docker compose --profile chia-tai up -d --build      # build image + bật db, redis, app1, app2, haproxy, nginx-chia-tai
docker compose --profile chia-tai ps                 # app1, app2 phải (healthy)
for i in $(seq 20); do curl -sk -o /dev/null -D - https://localhost/api/suc-khoe | grep -i x-ban-app; done | sort | uniq -c   # ca L2
docker compose --profile chia-tai down               # tắt
```
- Trang thống kê HAProxy: http://localhost:8404/thong-ke
- Bản production: `/dev/sms`, `/dev/ip` trả 404 → muốn thử OTP thì dùng đường bài 5.
- Sửa code → phải `--build` lại image thì app1, app2 mới thấy thay đổi.

## Đường Traefik (bài 6, để so sánh)

Trình duyệt → Traefik (https 8443, cấu hình bằng NHÃN trong `compose.yaml` + `traefik/dong.yml`) → app1 | app2.
So sánh nginx · HAProxy · Traefik: `docs/so-sanh-proxy.md`.

```bash
docker compose --profile traefik up -d --build                         # bật db, redis, app1, app2, traefik
# Chứng chỉ do mkcert bên Windows ký → Ubuntu chưa tin CA đó: chỉ đường tới CA (thiếu thì curl -s im lặng, không in gì)
CA="$(wslpath "$(powershell.exe -NoProfile -c '$env:LOCALAPPDATA' | tr -d '\r')")/mkcert/rootCA.pem"
for i in $(seq 20); do curl -sS --cacert "$CA" -o /dev/null -D - https://localhost:8443/api/suc-khoe | grep -i x-ban-app; done | sort | uniq -c   # ca L9
docker compose --profile traefik --profile app3 up -d app3             # ca L10: bản thứ 3, Traefik tự nhận
docker compose --profile traefik --profile app3 down                   # tắt
```
- Bảng điều khiển Traefik: http://localhost:8081/dashboard/

## Theo dõi web bằng Uptime Kuma (bài 7)
Kuma chạy chung đường chia-tai: `docker compose --profile chia-tai up -d` → mở http://localhost:3001

Lần đầu: trang **Setup Database** → chọn **SQLite** (1 file, đủ cho 1 máy) → tạo tài khoản quản trị
(mật khẩu riêng, đừng dùng lại mật khẩu nhân viên). Rồi **Add New Monitor**:

| Ô | Điền | Vì sao |
|---|---|---|
| Monitor Type | HTTP(s) | gọi như trình duyệt, đọc mã trả về |
| URL | `http://haproxy:8080/api/suc-khoe` | Kuma ở trong mạng Docker → gọi tên service, không gọi `localhost` (localhost = chính container Kuma) |
| Heartbeat Interval | 20 | 20 giây hỏi 1 lần |
| Retries | 1 | sai 1 lần chưa báo, sai lần 2 mới DOWN (tránh báo nhầm khi app khởi động lại) |
| Heartbeat Retry Interval | 20 | |

Vì sao không gọi qua nginx (`https://nginx-chia-tai`): chứng chỉ mkcert cấp cho tên `localhost`, gọi bằng tên khác là sai tên chứng chỉ.
Đổi lại: monitor này không bắt được lúc riêng nginx chết.

Thử (ca K11, K12): `docker compose --profile chia-tai stop app1 app2` → chờ ≤ 2 phút thấy DOWN → `start app1 app2` → UP.
Chỉ tắt app1 → vẫn UP (HAProxy chuyển hết sang app2).

## Mở web ra ngoài (bài 8)
- **Quick Tunnel (4G vào thử ngay):** `docker compose --profile chia-tai --profile tunnel up -d` → lấy link: `docker compose --profile tunnel logs cloudflared | grep trycloudflare.com` → thử xong tắt ngay: `docker compose --profile tunnel stop cloudflared`.
- **DuckDNS + Let's Encrypt (DNS-01):** điền `DUCKDNS_DOMAIN`, `DUCKDNS_TOKEN`, `ACME_EMAIL` vào `.env` → bật `--profile duckdns` (thử staging trước, chi tiết xem `docs/mo-ra-ngoai.md`).
- Kiểm tự động: `bash scripts/kiem-bai8.sh` (`--tunnel` / `--duckdns`).

## Triển khai lên AWS EC2 (bài 9)
- Chạy bằng file chồng `compose.aws.yaml` (`--profile aws`): `traefik-aws` mở `80`/`443` với Let's Encrypt DuckDNS + rate-limit OTP + HSTS, gọi `haproxy` → `app1` | `app2`.
- Xem chi tiết các bước an toàn (Free Plan + Budgets `$1` + IAM + `ufw`/bẫy Docker `DOCKER-USER`/`fail2ban` + dọn sạch tài nguyên): `docs/trien-khai-aws.md`.
- Kiểm tự động: `bash scripts/kiem-bai9.sh` (`--may-chu` / `--cong-khai <DOMAIN>`).
