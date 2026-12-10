/**
 * Tạo / đặt lại mật khẩu nhân viên thử trên MÁY DEV (bài 4). Em viết (tầng 3), dùng bamMatKhau của anh (b2).
 *
 * Chạy:  npm run seed                         → tạo nv1 / matkhau-thu-1
 *        npm run seed -- nv2 mat-khau-khac    → tạo nv2 với mật khẩu tự chọn
 * Chạy lại không thêm trùng: tên đã có thì chỉ đổi mật khẩu (ON CONFLICT ... DO UPDATE).
 * Cần: bảng nhan_vien đã có (TODO b1 + npm run db:migrate).
 */
import { dongKetNoi, layPool } from '../db/ket-noi';
import { bamMatKhau } from '../lib/mat-khau';

async function main() {
  const [ten = 'nv1', matKhau = 'matkhau-thu-1'] = process.argv.slice(2);
  const kq = await layPool().query(
    `INSERT INTO nhan_vien (ten_dang_nhap, mat_khau_bam) VALUES ($1, $2)
     ON CONFLICT (ten_dang_nhap) DO UPDATE SET mat_khau_bam = EXCLUDED.mat_khau_bam
     RETURNING id, (xmax = 0) AS moi_tao`,
    [ten, await bamMatKhau(matKhau)],
  );
  const { id, moi_tao } = kq.rows[0];
  console.log(`${moi_tao ? 'Đã tạo' : 'Đã đổi mật khẩu'} nhân viên ${ten} (id ${id})`);
}

main()
  .catch((loi) => {
    console.error('Seed lỗi:', loi instanceof Error ? loi.message : loi);
    process.exitCode = 1;
  })
  .finally(dongKetNoi);
