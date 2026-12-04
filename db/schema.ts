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
});
