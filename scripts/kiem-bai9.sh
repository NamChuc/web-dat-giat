#!/usr/bin/env bash
# Bài 9 — kiểm tra triển khai AWS EC2 (ca A1–A13 trong du_lieu/bai9_ca_thu.md).
# Cách chạy:
#   bash scripts/kiem-bai9.sh                       # kiểm tĩnh trên máy dev (compose, cổng, bí mật, cú pháp bash)
#   bash scripts/kiem-bai9.sh --may-chu             # chạy trên EC2 kiểm swap, ufw, fail2ban, acme.json
#   bash scripts/kiem-bai9.sh --cong-khai <DOMAIN>  # chạy từ WSL kiểm HTTPS thật trên AWS
set -euo pipefail

CHEDO="${1:-tinh}"
DOMAIN="${2:-${DUCKDNS_DOMAIN:-}}"
DAT=0
TRUOT=0

dat()   { DAT=$((DAT + 1));   echo "  ĐẠT  $1"; }
truot() { TRUOT=$((TRUOT + 1)); echo "  TRƯỢT $1"; }

[ -f .env ] && { set -a; source .env; set +a; }
[ -z "$DOMAIN" ] && DOMAIN="${DUCKDNS_DOMAIN:-}"

kiem_tinh() {
  echo "=== 1. A1: Compose hợp lệ cho 5 profile cũ + --profile aws ==="
  for pf in https chia-tai traefik tunnel duckdns; do
    if docker compose --profile "$pf" config -q 2>/dev/null; then
      dat "compose profile $pf hợp lệ"
    else
      truot "compose profile $pf lỗi"
    fi
  done

  if docker compose -f compose.yaml -f compose.aws.yaml --profile aws config -q 2>/dev/null; then
    dat "A1: compose.aws.yaml --profile aws hợp lệ"
  else
    truot "A1: compose.aws.yaml --profile aws lỗi"
  fi

  AWS_SERVICES=$(docker compose -f compose.yaml -f compose.aws.yaml --profile aws config --services 2>/dev/null || true)
  if echo "$AWS_SERVICES" | grep -qx 'nginx-chia-tai'; then
    truot "A1: nginx-chia-tai lọt vào profile aws"
  else
    dat "A1: nginx-chia-tai KHÔNG nằm trong profile aws"
  fi

  if echo "$AWS_SERVICES" | grep -qx 'traefik-aws' && echo "$AWS_SERVICES" | grep -qx 'haproxy'; then
    dat "A1: profile aws có đủ traefik-aws và haproxy"
  else
    truot "A1: profile aws thiếu traefik-aws hoặc haproxy"
  fi

  echo "=== 2. A1/A2: Cổng nội bộ giữ 127.0.0.1 (bỏ dòng comment #) & không lộ bí mật ==="
  if grep -v '^[[:space:]]*#' compose.yaml compose.aws.yaml | grep -Eq '"(3001|8404|8081|5432|6379|9443):'; then
    truot "A1: phát hiện cổng nội bộ thiếu 127.0.0.1: trong compose"
  else
    dat "A1: mọi cổng nội bộ đều giữ 127.0.0.1"
  fi

  if grep -v '^[[:space:]]*#' compose.aws.yaml | grep -q '"80:80"' && grep -v '^[[:space:]]*#' compose.aws.yaml | grep -q '"443:443"'; then
    dat "A1: traefik-aws mở đúng 80:80 và 443:443"
  else
    truot "A1: traefik-aws thiếu 80:80 hoặc 443:443"
  fi

  if git grep -nE 'DUCKDNS_TOKEN=[0-9a-fA-F-]{8,}' >/dev/null 2>&1 || [ -n "$(git ls-files '*.pem')" ]; then
    truot "A2: git có chứa token thật hoặc file .pem"
  else
    dat "A2: git không lộ token hoặc .pem"
  fi

  echo "=== 3. Cú pháp script shell (bash -n) & kiểm hồi quy ufw SSH 22/tcp ==="
  if bash -n scripts/chuan-bi-may-aws.sh scripts/kiem-bai8.sh scripts/kiem-bai9.sh; then
    dat "cú pháp bash sạch"
  else
    truot "lỗi cú pháp bash"
  fi

  dong_ssh=$(grep -nE '^[[:space:]]*sudo[[:space:]]+ufw[[:space:]]+allow[[:space:]]+22/tcp' scripts/chuan-bi-may-aws.sh | head -n1 | cut -d: -f1 || true)
  dong_bat=$(grep -nE '^[[:space:]]*sudo[[:space:]]+ufw[[:space:]]+--force[[:space:]]+enable' scripts/chuan-bi-may-aws.sh | head -n1 | cut -d: -f1 || true)
  if [ -n "$dong_ssh" ] && [ -n "$dong_bat" ] && [ "$dong_ssh" -lt "$dong_bat" ]; then
    dat "A6: chuan-bi-may-aws.sh mở 22/tcp (dòng $dong_ssh) trước khi bật ufw (dòng $dong_bat)"
  else
    truot "A6: chuan-bi-may-aws.sh thiếu ufw allow 22/tcp trước ufw --force enable!"
  fi
}

kiem_may_chu() {
  echo "=== Kiểm trên EC2 (A5, A6, A8, A9) ==="
  if swapon --show | grep -q '/swapfile'; then
    dat "A5: swap /swapfile đang bật"
  else
    truot "A5: chưa bật swap"
  fi

  UFW_OUT=$(sudo ufw status 2>/dev/null || true)
  if echo "$UFW_OUT" | grep -q 'Status: active' && echo "$UFW_OUT" | grep -qE '22/tcp[[:space:]]+ALLOW'; then
    dat "A6: ufw đang bật và cho phép 22/tcp"
  else
    truot "A6: ufw chưa bật hoặc thiếu 22/tcp (coi chừng khóa SSH!)"
  fi

  if sudo fail2ban-client status sshd 2>/dev/null | grep -q 'Journal matches'; then
    dat "A8: fail2ban sshd đang theo dõi systemd journal"
  else
    truot "A8: fail2ban sshd chưa hoạt động đúng"
  fi

  perm_size=$(docker compose -f compose.yaml -f compose.aws.yaml --profile aws exec -T traefik-aws sh -c 'stat -c "%a %s" /letsencrypt/acme.json 2>/dev/null || echo "0 0"')
  perm=$(echo "$perm_size" | awk '{print $1}')
  size=$(echo "$perm_size" | awk '{print $2}')
  if [ "$perm" = "600" ] && [ "$size" -gt 100 ]; then
    dat "A9: /letsencrypt/acme.json quyền $perm, kích thước $size byte"
  else
    truot "A9: acme.json chưa đạt (perm=$perm, size=$size)"
  fi
}

kiem_cong_khai() {
  if [ -z "$DOMAIN" ]; then
    truot "thiếu tên miền (truyền <DOMAIN> hoặc đặt DUCKDNS_DOMAIN trong .env)"
    return
  fi
  echo "=== Kiểm công khai https://$DOMAIN (A9b–A12) ==="

  redir=$(curl -sSI --max-time 8 "http://${DOMAIN}/" | tr -d '' | grep -iE '^(HTTP/|location:)' || true)
  if echo "$redir" | grep -qE '^HTTP/[0-9.]+ (301|308)' && echo "$redir" | grep -qi "https://${DOMAIN}"; then
    dat "A10: HTTP cổng 80 chuyển hướng sang HTTPS"
  else
    truot "A10: HTTP cổng 80 chưa chuyển hướng đúng sang HTTPS ($redir)"
  fi

  ok=0; app1=0; app2=0; hsts=0
  for i in $(seq 1 10); do
    hdr=$(curl -sS --max-time 8 -D - -o /dev/null "https://${DOMAIN}/api/suc-khoe" 2>/dev/null || true)
    if echo "$hdr" | grep -qE '^HTTP/[0-9.]+ 200'; then ok=$((ok + 1)); fi
    if echo "$hdr" | grep -qi 'x-ban-app:.*app1'; then app1=$((app1 + 1)); fi
    if echo "$hdr" | grep -qi 'x-ban-app:.*app2'; then app2=$((app2 + 1)); fi
    if echo "$hdr" | grep -qi 'strict-transport-security:'; then hsts=1; fi
  done
  if [ "$ok" = 10 ] && [ "$app1" -ge 1 ] && [ "$app2" -ge 1 ]; then
    dat "A9b/A11: 10/10 HTTPS thật trả 200 (app1=$app1, app2=$app2)"
  else
    truot "A9b/A11: ok=$ok/10 app1=$app1 app2=$app2"
  fi

  if [ "$hsts" = 1 ]; then
    dat "A10: có header Strict-Transport-Security"
  else
    truot "A10: thiếu header Strict-Transport-Security"
  fi

  sms_code=$(curl -sS --max-time 8 -o /dev/null -w '%{http_code}' "https://${DOMAIN}/dev/sms" || echo "000")
  if [ "$sms_code" = "404" ]; then
    dat "A10: https://${DOMAIN}/dev/sms trả 404"
  else
    truot "A10: /dev/sms trả $sms_code (phải 404)"
  fi

  bi_chan=0
  for i in $(seq 1 8); do
    code=$(curl -sS --max-time 8 -o /dev/null -w '%{http_code}' -X POST "https://${DOMAIN}/api/otp/gui"       -H "Content-Type: application/json"       -H "X-Forwarded-For: 1.2.3.$i"       -d "{"sdt":"090000010$i"}" || echo "000")
    if [ "$code" = "429" ]; then bi_chan=$((bi_chan + 1)); fi
  done
  if [ "$bi_chan" -ge 1 ]; then
    dat "A12: giả X-Forwarded-For vẫn bị Traefik chặn 429 ($bi_chan/8 lần)"
  else
    truot "A12: gửi 8 lần không bị Traefik chặn 429"
  fi
}

case "$CHEDO" in
  tinh)        kiem_tinh ;;
  --may-chu)   kiem_tinh; kiem_may_chu ;;
  --cong-khai) kiem_cong_khai ;;
  *) echo "Cách dùng: bash scripts/kiem-bai9.sh [--may-chu | --cong-khai <DOMAIN>]"; exit 2 ;;
esac

echo "=== KẾT QUẢ: ĐẠT $DAT | TRƯỢT $TRUOT ==="
[ "$TRUOT" = 0 ]
