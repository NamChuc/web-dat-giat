#!/usr/bin/env bash
# Bài 8 — kiểm tra mở web ra ngoài (P1–P11 trong du_lieu/bai8_ca_thu.md).
# Cách chạy:
#   bash scripts/kiem-bai8.sh             # kiểm tĩnh: compose 5 profile, P5 cổng/systemd, P10 không lộ token, P4(b) chống giả IP
#   bash scripts/kiem-bai8.sh --tunnel    # kiểm P1, P3 (10/10 200 app1+app2), P5 (/dev/sms 404), P6 (tắt tunnel -> 530/1033)
#   bash scripts/kiem-bai8.sh --duckdns   # kiểm P7 (acme.json 600), P8 (curl không --cacert 200 + openssl Let's Encrypt), P9 (recreate giữ cert)
set -euo pipefail

CHEDO="${1:-tinh}"
DAT=0
TRUOT=0

dat()   { DAT=$((DAT + 1));   echo "  ĐẠT  $1"; }
truot() { TRUOT=$((TRUOT + 1)); echo "  TRƯỢT $1"; }

[ -f .env ] && { set -a; source .env; set +a; }

kiem_tinh() {
  echo "=== 1. Compose hợp lệ cho cả 5 profile ==="
  for pf in https chia-tai traefik tunnel duckdns; do
    if docker compose --profile "$pf" config -q 2>/dev/null; then
      dat "compose profile $pf hợp lệ"
    else
      truot "compose profile $pf lỗi"
    fi
  done

  echo "=== 2. P5: cổng nội bộ bind 127.0.0.1 & systemd không tự bật tunnel ==="
  if grep -v '^[[:space:]]*#' compose.yaml | grep -Eq '"(3001|8404|8081|5432|6379|9443):'; then
    truot "P5/P10: phát hiện cổng quản trị/DB/dev thiếu 127.0.0.1:"
  else
    dat "P5/P10: mọi cổng quản trị/DB/dev đều bind 127.0.0.1"
  fi
  if grep -q -- '--profile tunnel' deploy/systemd/web-dat-giat.service; then
    truot "P5: web-dat-giat.service tự bật --profile tunnel"
  else
    dat "P5: web-dat-giat.service KHÔNG tự bật tunnel"
  fi

  echo "=== 3. P10: không lộ DUCKDNS_TOKEN trong git ==="
  if git grep -nE 'DUCKDNS_TOKEN=[0-9a-fA-F-]{8,}' >/dev/null 2>&1; then
    truot "P10: git có chứa DUCKDNS_TOKEN thật"
  else
    dat "P10: git không lộ DUCKDNS_TOKEN"
  fi

  echo "=== 4. P4(b): thử gửi header giả CF-Connecting-IP tới https://localhost ==="
  if curl -sk --max-time 2 https://localhost/api/suc-khoe >/dev/null 2>&1; then
    ma_cuoi=""
    bi_chan=0
    for i in $(seq 1 8); do
      code=$(curl -sk -o /dev/null -w '%{http_code}' -X POST "https://localhost/api/otp/gui" \
        -H "Content-Type: application/json" \
        -H "CF-Connecting-IP: 1.2.3.$i" \
        -d "{"sdt":"090000000$i"}")
      ma_cuoi="$code"
      if [ "$code" = "429" ]; then bi_chan=$((bi_chan + 1)); fi
    done
    if [ "$bi_chan" -ge 1 ]; then
      dat "P4(b): giả mạo CF-Connecting-IP vẫn bị nginx chặn 429 ($bi_chan/8 lần)"
    else
      truot "P4(b): gửi CF-Connecting-IP giả lách qua rate-limit cả 8/8 lần (mã cuối=$ma_cuoi)!"
    fi
  else
    echo "  BỎ QUA P4(b): https://localhost chưa bật (bật: docker compose --profile chia-tai up -d)"
  fi
}

kiem_tunnel() {
  echo "=== S1: Kiểm Cloudflare Quick Tunnel (P1, P3, P5, P6) ==="
  LINK=$(docker compose --profile tunnel logs cloudflared 2>&1 | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -n 1 || true)
  if [ -z "$LINK" ]; then
    truot "P1: chưa thấy link trycloudflare.com trong log cloudflared (đã bật --profile chia-tai --profile tunnel up -d chưa?)"
    return
  fi
  dat "P1: lấy được link công khai $LINK"

  echo "  -> P3: gọi $LINK/api/suc-khoe 10 lần"
  ok=0; app1=0; app2=0
  for i in $(seq 1 10); do
    hdr=$(curl -sS --max-time 8 -D - -o /dev/null "$LINK/api/suc-khoe" 2>/dev/null || true)
    if echo "$hdr" | grep -qE '^HTTP/[0-9.]+ 200'; then ok=$((ok + 1)); fi
    if echo "$hdr" | grep -qi 'x-ban-app:.*app1'; then app1=$((app1 + 1)); fi
    if echo "$hdr" | grep -qi 'x-ban-app:.*app2'; then app2=$((app2 + 1)); fi
  done
  if [ "$ok" = 10 ] && [ "$app1" -ge 1 ] && [ "$app2" -ge 1 ]; then
    dat "P3: 10/10 trả 200 (app1=$app1, app2=$app2)"
  else
    truot "P3: ok=$ok/10 app1=$app1 app2=$app2"
  fi

  sms_code=$(curl -sS --max-time 8 -o /dev/null -w '%{http_code}' "$LINK/dev/sms" || echo "000")
  if [ "$sms_code" = "404" ]; then
    dat "P5: $LINK/dev/sms trả 404"
  else
    truot "P5: $LINK/dev/sms trả $sms_code (phải 404)"
  fi

  echo "  -> P6: dừng cloudflared và kiểm ngắt truy cập"
  docker compose --profile tunnel stop cloudflared >/dev/null
  sleep 4
  off_code=$(curl -sS --max-time 8 -o /dev/null -w '%{http_code}' "$LINK/api/suc-khoe" || echo "000")
  local_code=$(curl -sk --max-time 4 -o /dev/null -w '%{http_code}' https://localhost/api/suc-khoe || echo "000")
  if [ "$off_code" = "530" ] || [ "$off_code" = "000" ] || [ "$off_code" = "502" ]; then
    dat "P6: sau khi dừng tunnel link trả $off_code; localhost vẫn $local_code"
  else
    truot "P6: tắt tunnel nhưng link vẫn trả $off_code"
  fi
}

kiem_duckdns() {
  echo "=== S2: Kiểm DuckDNS + Let's Encrypt (P7, P8, P9) ==="
  if [ -z "${DUCKDNS_DOMAIN:-}" ]; then
    truot "P7: chưa có DUCKDNS_DOMAIN trong .env"
    return
  fi
  perm_size=$(docker compose --profile duckdns exec -T traefik-duckdns sh -c 'stat -c "%a %s" /letsencrypt/acme.json 2>/dev/null || echo "0 0"')
  perm=$(echo "$perm_size" | awk '{print $1}')
  size=$(echo "$perm_size" | awk '{print $2}')
  if [ "$perm" = "600" ] && [ "$size" -gt 100 ]; then
    dat "P7: /letsencrypt/acme.json quyền $perm, kích thước $size byte"
  else
    truot "P7: acme.json chưa đạt (perm=$perm, size=$size)"
  fi

  code=$(curl -sS --max-time 8 --resolve "${DUCKDNS_DOMAIN}:9443:127.0.0.1" -o /dev/null -w '%{http_code}' "https://${DUCKDNS_DOMAIN}:9443/api/suc-khoe" || echo "000")
  if [ "$code" = "200" ]; then
    dat "P8: curl KHÔNG --cacert tới https://${DUCKDNS_DOMAIN}:9443/api/suc-khoe → 200"
  else
    truot "P8: curl trả $code (chứng chỉ chưa tin cậy hoặc staging?)"
  fi

  issuer=$(echo | openssl s_client -servername "$DUCKDNS_DOMAIN" -connect 127.0.0.1:9443 2>/dev/null | openssl x509 -noout -issuer 2>/dev/null || true)
  echo "  Issuer: $issuer"

  docker compose --profile duckdns up -d --force-recreate traefik-duckdns >/dev/null
  sleep 4
  code2=$(curl -sS --max-time 8 --resolve "${DUCKDNS_DOMAIN}:9443:127.0.0.1" -o /dev/null -w '%{http_code}' "https://${DUCKDNS_DOMAIN}:9443/api/suc-khoe" || echo "000")
  if [ "$code2" = "200" ]; then
    dat "P9: recreate traefik-duckdns vẫn giữ chứng chỉ trong volume du-lieu-acme → 200"
  else
    truot "P9: recreate xong trả $code2"
  fi
}

case "$CHEDO" in
  tinh)      kiem_tinh ;;
  --tunnel)  kiem_tinh; kiem_tunnel ;;
  --duckdns) kiem_tinh; kiem_duckdns ;;
  *) echo "Cách dùng: bash scripts/kiem-bai8.sh [--tunnel | --duckdns]"; exit 2 ;;
esac

echo "=== KẾT QUẢ: ĐẠT $DAT | TRƯỢT $TRUOT ==="
[ "$TRUOT" = 0 ]
