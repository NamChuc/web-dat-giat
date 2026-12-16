#!/usr/bin/env bash
# Bài 9 — chuẩn bị máy chủ EC2 Ubuntu 24.04 LTS mới tạo.
# Chạy 1 lệnh (có thể chạy lại nhiều lần không hỏng):
#   ANH_IP="$(curl -s https://checkip.amazonaws.com)/32" bash scripts/chuan-bi-may-aws.sh
set -euo pipefail

echo "=== 1. Tạo swap 2 GB (phòng hết RAM 2 GB khi build Docker trên t3.small) ==="
if ! swapon --show | grep -q '/swapfile'; then
  if [ ! -f /swapfile ]; then
    sudo fallocate -l 2G /swapfile || sudo dd if=/dev/zero of=/swapfile bs=1M count=2048 status=progress
    sudo chmod 600 /swapfile
    sudo mkswap /swapfile
  fi
  sudo swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  fi
  echo "  Đã bật swap 2 GB"
else
  echo "  Swap đã bật sẵn, bỏ qua"
fi

echo "=== 2. Cập nhật apt và cài Docker Engine + Compose plugin ==="
sudo apt-get update -y
if ! command -v docker >/dev/null 2>&1; then
  sudo apt-get install -y ca-certificates curl gnupg
  sudo install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  sudo chmod a+r /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo apt-get update -y
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  sudo usermod -aG docker "$USER"
  echo "  Đã cài Docker Engine và thêm $USER vào nhóm docker"
else
  echo "  Docker đã có sẵn ($(docker --version))"
fi

echo "=== 3. Bật tường lửa ufw (chặn vào mặc định, mở SSH 22 và web 80/443) ==="
sudo apt-get install -y ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
sudo ufw status verbose

echo "=== 4. Cài và bật fail2ban chống dò mật khẩu SSH (Ubuntu 24.04 dùng backend = systemd) ==="
sudo apt-get install -y fail2ban python3-systemd
CLIENT_IP="${ANH_IP:-}"
if [ -z "$CLIENT_IP" ] && [ -n "${SSH_CLIENT:-}" ]; then
  CLIENT_IP=$(echo "$SSH_CLIENT" | awk '{print $1}')
fi
IGNORE_LIST="127.0.0.1/8 ::1"
if [ -n "$CLIENT_IP" ]; then
  IGNORE_LIST="$IGNORE_LIST $CLIENT_IP"
fi

sudo tee /etc/fail2ban/jail.local >/dev/null <<EOF
[DEFAULT]
ignoreip = $IGNORE_LIST
bantime = 1h
findtime = 10m
maxretry = 5

[sshd]
enabled = true
port = ssh
backend = systemd
EOF

sudo systemctl enable --now fail2ban
sudo systemctl restart fail2ban
sudo fail2ban-client status sshd

echo "=== Hoàn tất chuẩn bị EC2 (nếu mới cài Docker, hãy đăng xuất SSH rồi đăng nhập lại để nhận nhóm docker) ==="
