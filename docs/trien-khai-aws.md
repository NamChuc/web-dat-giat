# Bài 9 — Triển khai web lên AWS EC2 (an toàn chi phí & tường lửa)

## 1. Kiến trúc trên EC2
```
Khách (Internet)
  ├─ HTTP :80   ──► traefik-aws (301/308 chuyển sang HTTPS)
  └─ HTTPS :443 ──► traefik-aws (Let's Encrypt DuckDNS + rateLimit /api/otp/ + HSTS)
                        │
                        ▼
                    haproxy:8080 ──► app1:3000 | app2:3000 ──► db:5432 / redis:6379
```
- File chồng `compose.aws.yaml` kế thừa `compose.yaml` nhưng chỉ kích hoạt dịch vụ cần cho máy chủ thật (`--profile aws`) và **không** kéo `nginx-chia-tai` (tránh tranh cổng `80`/`443` và không cần chứng chỉ `mkcert`).
- Các cổng nội bộ (`5432`, `6379`, `8404`, `3001`) vẫn bind `127.0.0.1` trên EC2; muốn xem `http://localhost:8404/thong-ke` từ máy nhà thì mở **SSH tunnel**:
  ```bash
  ssh -i ~/.ssh/<ten-khoa>.pem -L 8404:127.0.0.1:8404 ubuntu@<EC2_IP>
  ```

## 2. Thứ tự an toàn trước khi bật máy
1. Mở tài khoản AWS chọn **Free Plan** (`$100` credit 6 tháng, không tự trừ tiền thẻ nếu không tự nâng lên Paid Plan).
2. Đặt **AWS Budgets** (ngưỡng `$1`, gửi email báo động) **trước** khi Launch EC2.
3. Bật **MFA** cho Root, tạo **IAM User** riêng (có MFA) và đăng nhập bằng IAM User đó.
4. Launch EC2 **Ubuntu 24.04 LTS**, cấu hình **`t3.small`** (2 GB RAM), vùng **Singapore (`ap-southeast-1`)**.
5. **Security Group (tường lửa vòng ngoài của AWS):** inbound chỉ mở `22` (nguồn **My IP** `/32`), `80` (`0.0.0.0/0`), `443` (`0.0.0.0/0`). Tuyệt đối không mở `5432`, `6379`, `8404`, `3001`.

## 3. Chuẩn bị máy chủ & Thí nghiệm bẫy Docker lách `ufw`
Trên EC2, kéo repo về rồi chạy script chuẩn bị (tạo swap 2 GB, cài Docker Engine, bật `ufw`, bật `fail2ban` với `backend = systemd` cho Ubuntu 24.04):
```bash
ANH_IP="$(curl -s https://checkip.amazonaws.com)/32" bash scripts/chuan-bi-may-aws.sh
```

### Bẫy Docker lách `ufw` (tự kiểm chứng để nhớ lâu)
- **Vì sao xảy ra:** `ufw` ghi luật vào chuỗi `INPUT` của `iptables`, nhưng Docker ghi luật DNAT vào bảng `nat` (`PREROUTING`) rồi chuyển thẳng gói tin sang chuỗi `FORWARD`. Vì vậy, bất kỳ container nào publish `-p 8888:80` (mặc định bind `0.0.0.0`) đều **đi xuyên qua `ufw`** kể cả khi `ufw` đang chặn cổng `8888`.
- **Thử nghiệm (ca A7):**
  ```bash
  docker run -d --rm --name thu-bay-ufw -p 8888:80 nginx:1.29-alpine
  sudo iptables -t nat -L DOCKER -n | grep 8888
  ```
  Nếu Security Group tạm mở `8888` cho IP của bạn, từ máy nhà `curl http://<EC2_IP>:8888` vẫn trả `200` dù `ufw status` không mở `8888`.
- **Cách khóa sạch:**
  1. Trong `compose.yaml`, cổng nội bộ luôn bind `127.0.0.1:<port>:<port>` (gói ngoài mạng không tới được).
  2. Chặn bổ sung ở chuỗi `DOCKER-USER` (Docker xử lý chuỗi này **trước** các luật tự động của nó) và xóa container thử + gỡ luật `8888` khỏi Security Group.

## 4. Chạy web thật (staging trước, production sau)
1. Trỏ `datgiat.duckdns.org` về `<EC2_IP>` trên DuckDNS, điền `.env` (chép từ `.env.example`, đổi mật khẩu mới).
2. Xin chứng chỉ **staging** trước để kiểm tra ACME DNS-01 mà không bị giới hạn tốc độ:
   ```bash
   ACME_CA_SERVER=https://acme-staging-v02.api.letsencrypt.org/directory      docker compose -f compose.yaml -f compose.aws.yaml --profile aws up -d --build
   ```
3. Đẩy schema + dữ liệu mẫu: `docker compose -f compose.yaml -f compose.aws.yaml --profile aws exec app1 npx drizzle-kit push` (hoặc script seed).
4. Khi thấy `(STAGING)` trong `openssl`, xóa chứng chỉ staging trong volume rồi đổi sang production thật:
   ```bash
   docker compose -f compose.yaml -f compose.aws.yaml --profile aws stop traefik-aws
   docker compose -f compose.yaml -f compose.aws.yaml --profile aws exec -T app1 sh -c 'true'
   docker volume rm web-dat-giat_du-lieu-acme
   docker compose -f compose.yaml -f compose.aws.yaml --profile aws up -d
   ```

## 5. Checklist xóa sạch 100% tài nguyên sau khi học xong (ca A14)
1. Vào EC2 → Instances → chọn máy → **Instance state → Terminate (delete) instance** (không dùng Stop, vì EBS vẫn tính tiền khi Stop).
2. Kiểm tra vùng `ap-southeast-1`:
   - EC2 Instances: `0` máy đang chạy (`Terminated`).
   - Elastic Block Store → Volumes: `0` volume còn thừa.
   - Elastic Block Store → Snapshots: `0`.
   - Network & Security → Elastic IPs: `0`.
   - Load Balancers: `0`.
3. **Giữ nguyên** AWS Budgets `$1` để tiếp tục theo dõi tài khoản.
