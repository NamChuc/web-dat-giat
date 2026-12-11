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
