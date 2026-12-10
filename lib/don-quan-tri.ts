/**
 * lib/don-quan-tri.ts — đọc / đổi đơn cho trang quản trị (bài 4, PR C).
 * Đơn cho-xac-thuc (khách chưa nhập OTP, bài 5) bị ẩn: không có trong danh sách, không đổi được (coi như không có).
 * Chỉ gọi từ chỗ ĐÃ kiểm phiên nhân viên (trang /quan-tri, API /api/quan-tri/...). File này không tự kiểm phiên.
 *
 * Viết SQL thô qua layPool() (giống lib/xac-thuc.ts) để đọc được đúng câu lệnh gửi xuống Postgres.
 * Mọi giá trị từ ngoài vào đi qua $1, $2… (tham số) — KHÔNG ghép chuỗi → không bị SQL injection.
 */
import { layPool } from '@/db/ket-noi';
import { duocChuyen, laTrangThai, type TrangThai } from '@/lib/trang-thai';

export type DongDon = {
  id: number;
  maGoi: string;
  kgTinh: number;
  khuVuc: string;
  sdt: string;
  gioNhan: Date;
  tong: number;
  trangThai: TrangThai;
  taoLuc: Date;
};

/** 12 → 'GM-000012' (cùng cách app/api/don-hang/route.ts trả mã đơn cho khách) */
export function maDon(id: number): string {
  return `GM-${String(id).padStart(6, '0')}`;
}

/** Tối đa bao nhiêu đơn trên 1 trang. Chưa làm phân trang (ngoài phạm vi bài 4). */
export const SO_DON_TOI_DA = 100;

/**
 * Danh sách đơn cho trang quản trị — ĐƠN MỚI NHẤT LÊN TRƯỚC (ca Q7).
 * `loc` có giá trị → chỉ lấy đơn đang ở trạng thái đó (?trang-thai=moi).
 */
export async function layDanhSachDon(loc?: TrangThai): Promise<DongDon[]> {
  const kq = await layPool().query(
    `SELECT id, ma_goi, kg_tinh, khu_vuc, sdt, gio_nhan, tong, trang_thai, tao_luc
       FROM don_hang
      WHERE trang_thai <> 'cho-xac-thuc'
        AND ($1::varchar IS NULL OR trang_thai = $1)
      ORDER BY tao_luc DESC, id DESC
      LIMIT ${SO_DON_TOI_DA}`,
    [loc ?? null],
  );
  return kq.rows.map((r) => ({
    id: r.id,
    maGoi: r.ma_goi,
    kgTinh: r.kg_tinh,
    khuVuc: r.khu_vuc,
    sdt: r.sdt,
    gioNhan: r.gio_nhan,
    tong: r.tong,
    trangThai: r.trang_thai,
    taoLuc: r.tao_luc,
  }));
}

export type KetQuaDoi =
  | { ok: true; tu: TrangThai; den: TrangThai }
  | { ok: false; ma: 'khong-co' }
  | { ok: false; ma: 'sai-luat'; tu: TrangThai; den: TrangThai }
  | { ok: false; ma: 'vua-doi' };

/**
 * Đổi trạng thái 1 đơn, CHỈ khi đúng luật (lib/trang-thai.ts). DB lỗi thì ném lỗi gốc — API bắt và trả 503.
 *
 * Vì sao UPDATE có thêm "AND trang_thai = $3": 2 nhân viên cùng bấm 1 đơn gần như cùng lúc.
 * Người 1 đổi moi → da-nhan xong; người 2 vẫn tưởng đơn đang "moi" và bấm Hủy. Nếu chỉ "WHERE id = $2"
 * thì lệnh của người 2 vẫn chạy → đơn đã nhận bị hủy mà không ai kiểm luật lại. Thêm điều kiện thì
 * lệnh người 2 không khớp dòng nào (rowCount = 0) → báo "vừa có người đổi, tải lại trang".
 */
export async function doiTrangThai(id: number, den: TrangThai): Promise<KetQuaDoi> {
  const pool = layPool();
  const doc = await pool.query(`SELECT trang_thai FROM don_hang WHERE id = $1`, [id]);
  if (doc.rowCount === 0) return { ok: false, ma: 'khong-co' };

  const tu = doc.rows[0].trang_thai;
  if (tu === 'cho-xac-thuc') return { ok: false, ma: 'khong-co' }; // nhân viên không được duyệt thay khách
  if (!laTrangThai(tu) || !duocChuyen(tu, den)) return { ok: false, ma: 'sai-luat', tu, den };

  const ghi = await pool.query(
    `UPDATE don_hang SET trang_thai = $1 WHERE id = $2 AND trang_thai = $3`,
    [den, id, tu],
  );
  if (ghi.rowCount === 0) return { ok: false, ma: 'vua-doi' };
  return { ok: true, tu, den };
}
