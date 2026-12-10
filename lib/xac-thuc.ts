/**
 * lib/xac-thuc.ts — "Ai đang đăng nhập?" — kiểm phiên THẬT, dùng chung cho mọi trang/API quản trị (bài 4, PR B).
 * ANH VIẾT phần TODO b7 (tầng 1).
 *
 * Vì sao cần file này khi đã có proxy.ts: tài liệu Next 16 (node_modules/next/dist/docs/01-app/02-guides/authentication.md,
 * mục "Optimistic checks with Proxy" + "Creating a Data Access Layer") dặn proxy chỉ kiểm NHANH "có cookie không",
 * còn kiểm phiên thật (tra Redis/DB) đặt sát chỗ lấy dữ liệu. Cookie còn mà Redis đã xóa phiên (ca Q6) → hàm này trả null.
 *
 * cache() của React: trong CÙNG một lần vẽ trang, gọi layNhanVien() 3 chỗ cũng chỉ tra Redis 1 lần.
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { cookies } from 'next/headers';
 * import { layPool } from '@/db/ket-noi';
 * import { docPhien, TEN_COOKIE } from '@/lib/phien';
 */
import { cookies } from 'next/headers';
import { layPool } from '@/db/ket-noi';
import { docPhien, TEN_COOKIE } from '@/lib/phien';
import { cache } from 'react';

export type NhanVienDangNhap = { id: number; tenDangNhap: string };

export const layNhanVien = cache(async (): Promise<NhanVienDangNhap | null> => {
  // TODO b7a: idPhien = (await cookies()).get(TEN_COOKIE)?.value; không có → null
  const idPhien = (await cookies()).get(TEN_COOKIE)?.value;
  // TODO b7b: nhanVienId = await docPhien(idPhien); null → null
  if (!idPhien) {
    return null;
  }
  const nhanVienId = await docPhien(idPhien);
  if (!nhanVienId) {
    return null;
  }
  // TODO b7c: SQL lấy ten_dang_nhap theo id (nhân viên đã bị xóa khỏi bảng → null); trả { id, tenDangNhap }
  const kq = await layPool().query(
    `SELECT ten_dang_nhap FROM nhan_vien WHERE id = $1`,
    [nhanVienId],
  );
  if (kq.rowCount === 0) {
    return null;
  }
  const { ten_dang_nhap } = kq.rows[0];
  return { id: nhanVienId, tenDangNhap: ten_dang_nhap };
});
