# Bài 8 — Mở web ra ngoài (Cloudflare Quick Tunnel → DuckDNS + Let's Encrypt)

## 1. Vì sao không mở cổng router trực tiếp? (CGNAT & cổng 80/443 bị chặn)
- Đa số mạng cáp quang hộ gia đình ở Việt Nam đi qua **CGNAT** (nhà mạng chia chung 1 IP công khai cho nhiều nhà) hoặc chặn cổng `80`/`443` chiều vào → cấu hình Port Forwarding trên router không chạy được.
- Bài 8 dùng 2 giải pháp vượt CGNAT và chứng chỉ giả `mkcert`:
  1. **Cloudflare Quick Tunnel (`cloudflared`)**: container tự mở kết nối đi RA tới máy chủ Cloudflare, đổi lấy link công khai `https://<ngẫu-nhiên>.trycloudflare.com` mà không cần mở cổng router.
  2. **DuckDNS + Let's Encrypt (ACME DNS-01 qua Traefik)**: chứng chỉ **thật** mà mọi điện thoại/trình duyệt đều tin (khác `mkcert` chỉ máy nhà tin). Thay vì xác minh qua cổng 80 (HTTP-01), Traefik gọi API DuckDNS ghi bản ghi TXT tạm để Let's Encrypt kiểm tra (DNS-01) — không cần mở cổng 80.

## 2. Phần 1 — Mở nhanh bằng Cloudflare Quick Tunnel (`--profile tunnel`)
```bash
# Bật web chính + đường hầm công khai
docker compose --profile chia-tai --profile tunnel up -d

# Lấy link https://...trycloudflare.com để mở trên điện thoại 4G (tắt Wi-Fi)
docker compose --profile tunnel logs cloudflared | grep trycloudflare.com

# Đọc mã OTP khi đặt đơn trên 4G (do bản Docker production tắt /dev/sms)
docker compose logs app1 app2 | grep -i otp

# Kiểm IP thật điện thoại trong log nginx (không phải 172.x của container)
docker compose --profile chia-tai logs --tail=20 nginx-chia-tai

# TẮT NGAY khi thử xong để đóng truy cập từ Internet
docker compose --profile tunnel stop cloudflared
```
Kiểm tra tự động:
```bash
bash scripts/kiem-bai8.sh --tunnel
```

## 3. Phần 2 — Tên miền miễn phí DuckDNS + chứng chỉ Let's Encrypt thật (`--profile duckdns`)
1. Đăng nhập https://www.duckdns.org (bằng GitHub) → gõ tên miền phụ muốn tạo (vd `giatmoi-tenanh`) → bấm **add domain** → chép **token**.
2. Điền vào `.env` (file `.env` đã được `.gitignore`, **không** commit lên GitHub):
   ```dotenv
   DUCKDNS_DOMAIN=giatmoi-tenanh.duckdns.org
   DUCKDNS_TOKEN=<token-duckdns-của-anh>
   ACME_EMAIL=<email-của-anh>
   ```
3. **P7a — Luôn thử máy chủ STAGING trước** (tránh bị Let's Encrypt khóa giới hạn nếu cấu hình sai):
   ```bash
   ACME_CA_SERVER=https://acme-staging-v02.api.letsencrypt.org/directory \
     docker compose --profile chia-tai --profile duckdns up -d
   docker compose --profile duckdns logs -f traefik-duckdns
   # Kiểm chứng chỉ staging (sẽ thấy Issuer có chữ (STAGING))
   echo | openssl s_client -servername "$DUCKDNS_DOMAIN" -connect 127.0.0.1:9443 2>/dev/null | openssl x509 -noout -issuer -subject
   ```
4. **P7b — Đổi sang chứng chỉ PRODUCTION thật** (xóa volume staging cũ trước):
   ```bash
   docker compose --profile duckdns down
   docker volume rm web-dat-giat_du-lieu-acme
   docker compose --profile chia-tai --profile duckdns up -d
   bash scripts/kiem-bai8.sh --duckdns
   ```

## 4. Mang sang Bài 9 AWS cần đổi gì?
- Mở cổng `443:9443` ở service `traefik-duckdns` trong `compose.yaml` (bỏ `127.0.0.1:`) và cập nhật IP của EC2/Lightsail vào DuckDNS.
- Bật tường lửa `ufw` + `fail2ban` (và xử lý bẫy Docker bỏ qua `ufw`).
