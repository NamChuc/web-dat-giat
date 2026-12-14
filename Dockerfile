# Dockerfile — đóng app thành image để chạy nhiều bản (bài 6, tầng 3: em viết, anh đọc chú thích).
# Docs: https://nextjs.org/docs/app/api-reference/config/next-config-js/output (output: 'standalone')
#       https://docs.docker.com/build/building/multi-stage/
#
# 3 tầng (multi-stage): tầng sau chỉ CHÉP kết quả của tầng trước → image cuối không có mã nguồn,
# không có công cụ build, không có devDependencies → nhỏ hơn và ít thứ để tấn công hơn.
# Dùng node:24-slim (Debian) như CI (node 24); không dùng alpine vì gói tailwind/lightningcss cần bản musl riêng.

# --- Tầng 1 "cai": chỉ cài thư viện. Chép package*.json TRƯỚC mã nguồn để Docker giữ cache:
#     sửa code mà không đổi thư viện → build lại bỏ qua bước npm ci (nhanh hơn nhiều).
FROM node:24-slim AS cai
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- Tầng 2 "dung": build Next. Kết quả cần lấy: .next/standalone (server.js + đúng thư viện cần chạy)
#     và .next/static (CSS/JS cho trình duyệt — standalone KHÔNG tự chép, phải chép tay ở tầng 3).
FROM node:24-slim AS dung
WORKDIR /app
COPY --from=cai /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# --- Tầng 3 "chay": image thật sự chạy. Chỉ có node + kết quả build.
FROM node:24-slim AS chay
WORKDIR /app
# HOSTNAME=0.0.0.0: nghe mọi địa chỉ trong container (mặc định chỉ localhost → HAProxy gọi không tới)
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=dung --chown=node:node /app/.next/standalone ./
COPY --from=dung --chown=node:node /app/.next/static ./.next/static
# Repo chưa có thư mục public/ (ảnh, favicon tĩnh). Khi nào thêm thì bật dòng dưới:
# COPY --from=dung --chown=node:node /app/public ./public
# Chạy bằng user "node" (có sẵn trong image), không chạy bằng root
USER node
EXPOSE 3000
CMD ["node", "server.js"]
