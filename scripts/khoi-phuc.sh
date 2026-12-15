#!/usr/bin/env bash
# Bài 7 · S2 — khôi phục DB giatmoi từ 1 file sao lưu. GHI ĐÈ dữ liệu hiện tại → phải hỏi trước (K8).
# Cách dùng: bash scripts/khoi-phuc.sh ~/sao-luu/giatmoi_2026-12-15_020000.sql.gz
# Kiểm: bash scripts/kiem-bai7.sh (ca K7, K8). Anh điền TODO k1–k4.
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
FILE="${1:-}"

# TODO k1: không đưa file → in cách dùng, thoát mã 2 (exit 2)
if [[ -z "$FILE" ]]; then
    echo "Cách dùng: bash scripts/khoi-phuc.sh <file-sao-luu.sql.gz>" >&2
    exit 2
fi

# TODO k2: file không có (test -f) hoặc nén hỏng (gunzip -t) → báo, thoát mã 2
#   (đường dẫn tương đối như ~/sao-luu/... phải kiểm TRƯỚC khi cd sang repo)
if ! test -f "$FILE"; then
    echo "File không tồn tại: $FILE" >&2
    exit 2
fi

if ! gunzip -t "$FILE"; then
    echo "File nén bị hỏng: $FILE" >&2
    exit 2
fi

cd "$REPO"
set -a; source ./.env; set +a

# TODO k3: hỏi "Ghi đè DB ... ? Gõ 'co' để tiếp: " (read -r -p ...). Khác 'co' → in "Đã hủy", thoát mã 1, KHÔNG đụng DB
read -r -p "Ghi đè DB $POSTGRES_DB từ $FILE ? Gõ 'co' để tiếp: " ANH
if [[ "$ANH" != "co" ]]; then
    echo "Đã hủy" >&2
    exit 1
fi
# TODO k4: giải nén ra luồng (gunzip -c) | docker compose exec -T db psql ...
#   psql cần -U, -d và -v ON_ERROR_STOP=1 (gặp lỗi SQL là dừng, không chạy nửa vời rồi báo xong)
#   xong in "Đã khôi phục từ <file>"
gunzip -c "$FILE" | docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1
echo "Đã khôi phục từ $FILE"