#!/usr/bin/env bash
# Kiểm nginx bằng curl — ca H2–H5 (H1 phải mở Chrome xem ổ khóa). Bài 5, PR C.
# Cần: docker compose --profile https up -d  VÀ  npm run dev:nginx đang chạy (502 = app chưa chạy / đang chạy npm run dev thường).
# Chạy: bash scripts/kiem-nginx.sh   (chạy lại phải chờ ~1 phút: "xô" OTP 5 request/phút cần thời gian đầy lại)
set -uo pipefail
dat=0; truot=0
ket_qua() { if [ "$1" = 1 ]; then echo "ĐẠT  $2"; dat=$((dat+1)); else echo "TRƯỢT $2"; truot=$((truot+1)); fi; }

# H2: http → 301 sang https
dau=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' http://localhost/dat-hang)
[ "$dau" = "301 https://localhost/dat-hang" ] && ok=1 || ok=0
ket_qua $ok "H2 http://localhost/dat-hang → $dau"

# H3: 30 lần POST /api/otp/gui với SĐT sai (app trả 400, không gửi SMS) → phần vượt bị nginx trả 429
ma=$(for i in $(seq 30); do curl -sk -o /dev/null -w '%{http_code}\n' -X POST https://localhost/api/otp/gui \
      -H 'content-type: application/json' -d '{"sdt":"abc"}'; done | sort | uniq -c | tr '\n' ' ')
# ĐẠT khi: có 429 và mọi mã còn lại là 400 (app trả lời) — 502 = app chưa chạy, không tính
echo "$ma" | grep -q ' 429' && ! echo "$ma" | grep -Eq ' (5[0-9][0-9]|200)' && ok=1 || ok=0
ket_qua $ok "H3 30 lần /api/otp/gui → [số lần · mã]: $ma"

# H4: 30 lần GET / → không bị chặn
ma=$(for i in $(seq 30); do curl -sk -o /dev/null -w '%{http_code}\n' https://localhost/; done | sort | uniq -c | tr '\n' ' ')
# ĐẠT khi: cả 30 lần đều 200
[ "$(echo $ma)" = "30 200" ] && ok=1 || ok=0
ket_qua $ok "H4 30 lần / → $ma"

# H5a: có header HSTS (cả trên trang thường lẫn khi bị 429)
curl -skI https://localhost/ | grep -qi '^strict-transport-security: max-age=' && ok=1 || ok=0
ket_qua $ok "H5a có Strict-Transport-Security"

# H5b: app nhận được IP khách (không null)
ip=$(curl -sk https://localhost/dev/ip)
echo "$ip" | grep -q '"ip":"[0-9a-f.:]\+"' && ok=1 || ok=0
ket_qua $ok "H5b /dev/ip → $ip"

echo "Tổng: $dat ĐẠT · $truot TRƯỢT"
[ "$truot" = 0 ]
