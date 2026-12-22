import { pgTable, serial, integer, varchar, boolean, text, timestamp } from 'drizzle-orm/pg-core';
export const donHang = pgTable('don_hang', {
  id: serial('id').primaryKey(),
  maGoi: varchar('ma_goi', { length: 20 }).notNull(),
  kgUoc: integer('kg_uoc').notNull(),
  doTrang: boolean('do_trang').notNull().default(false),
  khuVuc: varchar('khu_vuc', { length: 50 }).notNull(),
  gioNhan: timestamp('gio_nhan', { withTimezone: true }).notNull(),
  gioGiao: timestamp('gio_giao', { withTimezone: true }).notNull(),
  sdt: varchar('sdt', { length: 16 }).notNull(),
  ghiChu: text('ghi_chu'),
  kgTinh: integer('kg_tinh').notNull(),
  tienGiat: integer('tien_giat').notNull(),
  phuPhi: integer('phu_phi').notNull(),
  phiGiao: integer('phi_giao').notNull(),
  tong: integer('tong').notNull(),
  taoLuc: timestamp('tao_luc', { withTimezone: true }).notNull().defaultNow(),
  // Bài 4 PR C: moi → da-nhan → dang-giat → dang-giao → xong (huy khi moi/da-nhan). Luật: lib/trang-thai.ts.
  // Đơn đã có trước migration tự nhận 'moi' (DEFAULT).
  trangThai: varchar('trang_thai', { length: 20 }).notNull().default('moi'),
});

// TODO b1 (anh, bài 4): bảng nhan_vien — nhân viên tiệm, đăng nhập trang quản trị.
//   Viết `export const nhanVien = pgTable('nhan_vien', { ... })` giống cách anh viết donHang ở trên, 4 cột:
//   - id            : serial, khóa chính
//   - tenDangNhap   : cột 'ten_dang_nhap', varchar dài 50, bắt buộc, KHÔNG TRÙNG (.unique()) — lệnh seed + test dựa vào đây
//   - matKhauBam    : cột 'mat_khau_bam', text, bắt buộc — chỉ lưu chuỗi băm, không bao giờ lưu mật khẩu thô
//   - taoLuc        : cột 'tao_luc', timestamp có múi giờ, bắt buộc, mặc định giờ hiện tại
//   Viết xong: npm run db:generate → mở file .sql mới trong db/migrations đọc xem → npm run db:migrate
//   Kiểm: docker compose exec db psql -U giatmoi -c '\d nhan_vien'
export const nhanVien = pgTable('nhan_vien', {
  id: serial('id').primaryKey(),
  tenDangNhap: varchar('ten_dang_nhap', { length: 50 }).notNull().unique(),
  matKhauBam: text('mat_khau_bam').notNull(),
  taoLuc: timestamp('tao_luc', { withTimezone: true }).notNull().defaultNow(),
});

// Bài 10 (S2): bảng kho_tam thay Redis khi chạy trên Cloudflare Workers (phiên, OTP, đếm sai, giới hạn IP).
// Chạy Docker/local vẫn dùng Redis thật; bảng này không ảnh hưởng các bảng nghiệp vụ.
export const khoTam = pgTable('kho_tam', {
  khoa: text('khoa').primaryKey(),
  giaTri: text('gia_tri').notNull(),
  hetHan: timestamp('het_han', { withTimezone: true }),
});
