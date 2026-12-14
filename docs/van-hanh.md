# Vận hành (bài 7): tự bật web · sao lưu · khôi phục

| Việc | Lệnh |
|---|---|
| Cài / cài lại unit sau khi sửa | `bash scripts/cai-systemd.sh` |
| Kiểm tự động K4, K6–K9 + soi unit | `bash scripts/kiem-bai7.sh 2>&1 \| tee scripts/log-kiem-bai7.txt` |
| Xem web có đang được systemd giữ | `systemctl status web-dat-giat` |
| Nhật ký | `journalctl -u web-dat-giat -n 50` · `journalctl -u sao-luu -n 20` |
| Sao lưu ngay | `sudo systemctl start sao-luu.service` (hoặc `bash scripts/sao-luu.sh`) |
| Khôi phục | `bash scripts/khoi-phuc.sh ~/sao-luu/<file>.sql.gz` |

## Thử tay sau khi cài (K1, K2, K3, K5)
CA để curl tin chứng chỉ mkcert: `CA=/mnt/c/Users/chuch/AppData/Local/mkcert/rootCA.pem`

**K1 — tự bật khi mở máy.**
1. `docker compose --profile chia-tai down` — xóa container, để chắc lát nữa web lên là nhờ systemd, không phải Docker Desktop tự bật lại.
2. PowerShell Windows: `wsl --shutdown` → mở lại cửa sổ Ubuntu, **không gõ docker**.
3. `for i in $(seq 60); do curl -sS --cacert $CA -o /dev/null -w "%{http_code}\n" https://localhost/api/suc-khoe 2>/dev/null | grep -q 200 && { echo "200 sau $i giây"; break; }; sleep 1; done`
   Đúng khi: in "200 sau N giây" với N ≤ 60.

**K2 — Docker Desktop chưa bật.** Thoát Docker Desktop (khay hệ thống → Quit) → `wsl --shutdown` → mở Ubuntu →
`journalctl -u web-dat-giat -f` thấy báo lỗi + "Scheduled restart" mỗi 15 giây → bật Docker Desktop → trong ≤ 2 phút thấy compose chạy, lệnh curl K1 ra 200.

**K3 — dừng / bật bằng systemd.** `sudo systemctl stop web-dat-giat` → curl K1 không kết nối được → `sudo systemctl start web-dat-giat` → 200.

**K5 — hẹn giờ.** `systemctl list-timers sao-luu.timer` → cột NEXT là 02:00 ngày kế. Chạy bù: `systemctl show sao-luu.timer -p Persistent` → `Persistent=yes`.
