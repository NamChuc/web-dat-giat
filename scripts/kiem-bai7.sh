#!/usr/bin/env bash
# Bài 7 — kiểm tự động ca K4, K6, K7, K8, K9 + soi unit systemd (K2, K5 phần viết file). Em viết sẵn, anh chỉ chạy.
# Chạy: bash scripts/kiem-bai7.sh 2>&1 | tee scripts/log-kiem-bai7.txt      (cần DB đang chạy)
# K1, K2 (chạy thật), K3, K5 (list-timers) phải cài systemd rồi gõ tay — xem cuối file docs/van-hanh.md.
#
# K7 XÓA bảng don_hang rồi khôi phục bằng script của anh. Trước đó script này tự chụp 1 bản an toàn riêng
# (~/sao-luu-an-toan/) bằng lệnh của nó; khôi phục của anh sai → tự trả DB về bản an toàn.
set -uo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO"
set -a; source ./.env; set +a
DAT=0; TRUOT=0
dat()   { echo "  ĐẠT   $1"; DAT=$((DAT + 1)); }
truot() { echo "  TRƯỢT $1"; TRUOT=$((TRUOT + 1)); }
sql()   { docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "$1" 2>/dev/null; }
docker compose exec -T db pg_isready -q -U "$POSTGRES_USER" || { echo "DB chưa chạy → docker compose up -d db rồi chạy lại"; exit 1; }

THU=$(mktemp -d); trap 'rm -rf "$THU"' EXIT
export THU_MUC_SAO_LUU="$THU/sao-luu"      # sao-luu.sh ghi vào thư mục thử, không đụng ~/sao-luu thật

echo "== Unit systemd (soi file, chưa cài) =="
D=deploy/systemd
if out=$(systemd-analyze verify "$D/web-dat-giat.service" "$D/sao-luu.service" "$D/sao-luu.timer" 2>&1) && [ -z "$out" ]; then
  dat "systemd-analyze verify 3 file sạch"
else truot "systemd-analyze verify báo: $(echo "$out" | head -3 | tr '\n' ' ')"; fi
co() { grep -qE "^$2\$" "$D/$1"; }
co web-dat-giat.service 'Restart=on-failure' && co web-dat-giat.service 'RestartSec=15' \
  && dat "K2 tự thử lại sau 15 giây" || truot "K2 thiếu Restart=on-failure / RestartSec=15"
co web-dat-giat.service 'StartLimitIntervalSec=0' && dat "K2 không bỏ cuộc sau 5 lần hỏng" || truot "K2 thiếu StartLimitIntervalSec=0 ([Unit])"
co web-dat-giat.service 'RemainAfterExit=yes' && dat "K3 compose thoát vẫn coi là đang chạy" || truot "K3 thiếu RemainAfterExit=yes"
co web-dat-giat.service 'WantedBy=multi-user.target' && dat "K1 gắn mốc khởi động" || truot "K1 thiếu WantedBy=multi-user.target"
LICH=$(grep -oP '^OnCalendar=\K.*' "$D/sao-luu.timer" | head -1)
CHUAN=$(systemd-analyze calendar "${LICH:-trống}" 2>/dev/null | grep -oP 'Normalized form: \K.*')
[ "$CHUAN" = "*-*-* 02:00:00 Asia/Ho_Chi_Minh" ] && dat "K5 OnCalendar = 02:00 giờ VN mỗi ngày" || truot "K5 OnCalendar='$LICH' → '$CHUAN' (cần *-*-* 02:00:00 Asia/Ho_Chi_Minh)"
co sao-luu.service 'Restart=on-failure' && dat "K5 sao lưu hỏng lúc mở máy → tự thử lại" || truot "K5 sao-luu.service thiếu Restart=on-failure"
co sao-luu.timer 'Persistent=true' && dat "K5 máy tắt lúc 2 giờ → chạy bù" || truot "K5 thiếu Persistent=true"

echo "== K9 mật khẩu không ghi cứng =="
if grep -rqF "$POSTGRES_PASSWORD" scripts/sao-luu.sh scripts/khoi-phuc.sh "$D"; then truot "K9 thấy mật khẩu DB trong script/unit"
else dat "K9 không có mật khẩu DB trong script/unit"; fi

echo "== K4 sao lưu chạy tay =="
if RA=$(bash scripts/sao-luu.sh); then
  echo "$RA" | grep -q "^Đã sao lưu: .*giatmoi_.*\.sql\.gz$" && dat "K4 in dòng 'Đã sao lưu: <file>' (journalctl của systemd sẽ thấy)" \n    || truot "K4 không in dòng 'Đã sao lưu: <file>' ra màn hình (in ra: '$(echo "$RA" | tail -1)')"
  F=$(ls -1t "$THU_MUC_SAO_LUU"/giatmoi_*.sql.gz 2>/dev/null | head -1)
  if [ -n "$F" ] && [ -s "$F" ] && gunzip -t "$F" 2>/dev/null; then dat "K4 có file $(basename "$F") $(stat -c %s "$F") byte, gunzip -t sạch"
  else truot "K4 không thấy file .sql.gz hợp lệ trong thư mục sao lưu"; fi
  [ -n "$F" ] && [ "$(stat -c %a "$F")" = 600 ] && dat "K9 file sao lưu quyền 600" || truot "K9 quyền file = $( [ -n "$F" ] && stat -c %a "$F")"
  ls "$THU_MUC_SAO_LUU"/*.tam >/dev/null 2>&1 && truot "K4 còn sót file .tam" || dat "K4 không sót file .tam"
  # grep -c đọc hết (grep -q thoát sớm → zcat bị ngắt → pipefail báo sai)
  [ "$(zcat "$F" 2>/dev/null | grep -c 'DROP TABLE IF EXISTS public.don_hang')" -ge 1 ] && dat "K7 bản sao lưu có lệnh xóa bảng cũ (--clean --if-exists)" \
    || truot "K7 bản sao lưu thiếu DROP TABLE IF EXISTS (thiếu --clean --if-exists → khôi phục đè lên bảng cũ sẽ lỗi)"
else truot "K4 sao-luu.sh thoát lỗi"; F=""; fi

echo "== K4b docker chưa sẵn sàng (như lúc mở máy) =="
mkdir -p "$THU/bin"; printf '#!/bin/sh\nexit 1\n' > "$THU/bin/docker"; chmod +x "$THU/bin/docker"
TRUOC_K4B=$(ls -1 "$THU_MUC_SAO_LUU" | wc -l)
PATH="$THU/bin:$PATH" bash scripts/sao-luu.sh >/dev/null 2>&1; MA=$?
[ $MA -ne 0 ] && dat "K4b docker hỏng → sao-luu.sh thoát lỗi (mã $MA)" || truot "K4b docker hỏng mà sao-luu.sh thoát 0"
ls "$THU_MUC_SAO_LUU"/*.tam >/dev/null 2>&1 && truot "K4b còn sót file .tam" || dat "K4b không sót file .tam"
[ "$(ls -1 "$THU_MUC_SAO_LUU" | wc -l)" = "$TRUOC_K4B" ] && dat "K4b không xóa bản cũ khi hỏng" || truot "K4b số bản đổi khi hỏng"

echo "== K6 giữ 7 bản =="
for n in 1 2 3 4 5 6 7 8 9; do
  f="$THU_MUC_SAO_LUU/giatmoi_2020-01-0${n}_020000.sql.gz"; echo gia | gzip > "$f"; touch -d "2020-01-0$n 02:00" "$f"
done
bash scripts/sao-luu.sh >/dev/null 2>&1
SO=$(ls -1 "$THU_MUC_SAO_LUU"/giatmoi_*.sql.gz | wc -l)
[ "$SO" = 7 ] && dat "K6 còn đúng 7 bản" || truot "K6 còn $SO bản (cần 7)"
[ ! -e "$THU_MUC_SAO_LUU/giatmoi_2020-01-01_020000.sql.gz" ] && [ -e "$THU_MUC_SAO_LUU/giatmoi_2020-01-09_020000.sql.gz" ] \
  && dat "K6 xóa bản CŨ nhất, giữ bản mới" || truot "K6 xóa nhầm bản (cần xóa bản cũ nhất)"

DEM() { sql "select count(*) || '|' || coalesce(max(id),0) || '|' || (select last_value from don_hang_id_seq) from don_hang"; }
TRUOC=$(DEM)

echo "== K8 khôi phục phải từ chối khi sai =="
bash scripts/khoi-phuc.sh </dev/null >/dev/null 2>&1; [ $? -ne 0 ] && dat "K8 không đưa file → thoát lỗi" || truot "K8 không đưa file mà thoát 0"
bash scripts/khoi-phuc.sh "$THU/khong-co.sql.gz" </dev/null >/dev/null 2>&1; [ $? -ne 0 ] && dat "K8 file không có → thoát lỗi" || truot "K8 file không có mà thoát 0"
echo "khong phai gzip" > "$THU/hong.sql.gz"
bash scripts/khoi-phuc.sh "$THU/hong.sql.gz" </dev/null >/dev/null 2>&1; [ $? -ne 0 ] && dat "K8 file hỏng → thoát lỗi" || truot "K8 file hỏng mà thoát 0"
if [ -n "$F" ]; then
  echo khong | bash scripts/khoi-phuc.sh "$F" >/dev/null 2>&1; MA=$?
  [ $MA -ne 0 ] && [ "$(DEM)" = "$TRUOC" ] && dat "K8 trả lời 'khong' → hủy, DB không đổi" || truot "K8 trả lời 'khong' → mã $MA, DB $(DEM) (trước $TRUOC)"
fi

echo "== K7 xóa bảng don_hang rồi khôi phục =="
if [ -z "$F" ]; then truot "K7 bỏ qua: K4 chưa tạo được bản sao lưu"; else
  AN_TOAN="$HOME/sao-luu-an-toan/truoc-k7_$(date +%F_%H%M%S).sql.gz"
  mkdir -p "$(dirname "$AN_TOAN")"
  ( umask 077; docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists | gzip > "$AN_TOAN" )
  gunzip -t "$AN_TOAN" || { echo "Không chụp được bản an toàn → DỪNG, không xóa bảng"; exit 1; }
  echo "  bản an toàn: $AN_TOAN · trước: số đơn|id lớn nhất|bộ đếm id = $TRUOC"
  sql "drop table don_hang cascade" >/dev/null
  [ "$(sql "select to_regclass('public.don_hang') is null")" = t ] && echo "  đã xóa bảng don_hang"
  echo co | bash scripts/khoi-phuc.sh "$F" >/dev/null 2>&1; MA=$?
  SAU=$(DEM)
  if [ $MA -eq 0 ] && [ "$SAU" = "$TRUOC" ]; then dat "K7 khôi phục: $SAU khớp trước khi xóa"
  else
    truot "K7 khôi phục mã $MA, sau = '${SAU}' (trước $TRUOC) → em trả DB về bản an toàn"
    gunzip -c "$AN_TOAN" | docker compose exec -T db psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null \
      && echo "  đã trả về bản an toàn: $(DEM)" || echo "  TRẢ VỀ HỎNG — khôi phục tay: gunzip -c $AN_TOAN | docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB"
  fi
fi

echo "== Tổng: ĐẠT $DAT · TRƯỢT $TRUOT =="
[ "$TRUOT" = 0 ]
