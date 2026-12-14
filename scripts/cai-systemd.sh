#!/usr/bin/env bash
# Bài 7 — cài 3 unit trong deploy/systemd/ vào systemd. Chạy lại sau MỖI lần sửa unit (chép đè + nạp lại).
# Cần sudo (systemd cấp hệ thống nằm ở /etc/systemd/system, chủ là root).
set -euo pipefail
cd "$(dirname "$0")/.."
D=deploy/systemd
chmod +x scripts/sao-luu.sh scripts/khoi-phuc.sh                                          # systemd chỉ chạy file có quyền thực thi
chmod 644 "$D"/*.service "$D"/*.timer                                                      # file unit KHÔNG được có quyền thực thi (systemd cảnh báo)
systemd-analyze verify "$D/web-dat-giat.service" "$D/sao-luu.service" "$D/sao-luu.timer"   # sai cú pháp → dừng, không cài
sudo install -m 644 "$D/web-dat-giat.service" "$D/sao-luu.service" "$D/sao-luu.timer" /etc/systemd/system/
sudo systemctl daemon-reload                       # systemd đọc lại file unit vừa chép
sudo systemctl enable web-dat-giat.service         # tự bật khi Ubuntu khởi động (K1)
sudo systemctl enable --now sao-luu.timer          # bật hẹn giờ ngay + mỗi lần khởi động (K5)
systemctl is-enabled web-dat-giat.service sao-luu.timer
systemctl list-timers sao-luu.timer --no-pager
echo "Xong. Thử K1–K3, K5: docs/van-hanh.md"
