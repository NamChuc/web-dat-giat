#!/usr/bin/env bash
# Bài 7 · S2 — sao lưu DB giatmoi ra ~/sao-luu/giatmoi_<ngày>_<giờ>.sql.gz, giữ 7 bản mới nhất.
# Chạy tay: bash scripts/sao-luu.sh · Kiểm: bash scripts/kiem-bai7.sh (ca K4, K6, K9)
# Anh điền TODO b1–b5. Dòng đã viết sẵn thì giữ nguyên.
set -euo pipefail            # lỗi ở BẤT KỲ lệnh nào (kể cả giữa ống |) là dừng ngay — sao lưu hỏng mà báo xong là tệ nhất
REPO="$(cd "$(dirname "$0")/.." && pwd)"     # thư mục repo, tính theo vị trí file này (systemd không đứng sẵn ở đây)
THU_MUC="${THU_MUC_SAO_LUU:-$HOME/sao-luu}"   # kiem-bai7.sh đổi sang thư mục thử bằng biến này
GIU=7
cd "$REPO"
set -a; source ./.env; set +a                  # lấy POSTGRES_USER, POSTGRES_DB từ .env — KHÔNG ghi mật khẩu vào file này (K9)

# TODO b1: file tạo ra chỉ chủ đọc được (quyền 600, K9) → 1 lệnh đặt "mặt nạ quyền" trước khi tạo file (umask ...)
umask 077

mkdir -p "$THU_MUC"
TEN="$THU_MUC/giatmoi_$(date +%F_%H%M%S).sql.gz"
trap 'rm -f -- "$TEN.tam"' EXIT   # (15/12) hỏng giữa chừng → xóa file tạm; xong bình thường thì .tam đã mv đi, lệnh này không làm gì

# TODO b2: xuất DB ra "$TEN.tam" (tên tạm — chưa xong thì chưa mang tên thật):
#   docker compose exec -T db pg_dump ... | gzip > "$TEN.tam"
#   -T: không cấp bàn phím ảo (chạy từ systemd không có bàn phím)
#   pg_dump cần -U, -d (biến ở trên) và 2 cờ để file khôi phục TỰ XÓA bảng cũ trước khi tạo lại: --clean --if-exists
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists | gzip > "$TEN.tam"

# TODO b3: kiểm file nén không hỏng (gunzip -t) rồi mới đổi "$TEN.tam" thành "$TEN" (mv)
gunzip -t "$TEN.tam" 
mv "$TEN.tam" "$TEN"
# TODO b4: giữ 7 bản mới nhất: liệt kê giatmoi_*.sql.gz mới → cũ (ls -1t), bỏ GIU dòng đầu (tail -n +...), xóa phần còn lại (xargs -r rm --)
ls -1t "$THU_MUC"/giatmoi_*.sql.gz | tail -n +$((GIU + 1)) | xargs -r rm --
# TODO b5: in 1 dòng "Đã sao lưu: <tên file>" (journalctl sẽ thấy dòng này)
echo "Đã sao lưu: $TEN"
