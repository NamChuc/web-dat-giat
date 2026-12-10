// Ca Q7 (phần lọc), Q8, Q9 ở tầng thư viện (bài 4, PR C). Cần Postgres đang chạy + đã npm run db:migrate.
import { afterAll, describe, expect, it } from 'vitest';
import { dongKetNoi, layPool } from '@/db/ket-noi';
import { doiTrangThai, layDanhSachDon, maDon } from './don-quan-tri';
import type { TrangThai } from './trang-thai';

afterAll(dongKetNoi);

/** Chèn thẳng 1 đơn thử vào DB với trạng thái cho trước → trả id */
async function chenDonThu(trangThai: TrangThai = 'moi'): Promise<number> {
  const kq = await layPool().query(
    `INSERT INTO don_hang (ma_goi, kg_uoc, khu_vuc, gio_nhan, gio_giao, sdt, ghi_chu,
                           kg_tinh, tien_giat, phu_phi, phi_giao, tong, trang_thai)
     VALUES ('tieu-chuan', 5, 'Quận 1', now() + interval '1 day', now() + interval '2 day', '+84900000000',
             'Ca thử bài 4 PR C', 5, 125000, 0, 15000, 140000, $1)
     RETURNING id`,
    [trangThai],
  );
  return kq.rows[0].id;
}

async function trangThaiTrongDb(id: number): Promise<string> {
  return (await layPool().query(`SELECT trang_thai FROM don_hang WHERE id = $1`, [id])).rows[0].trang_thai;
}

describe('lib/don-quan-tri', () => {
  it('maDon: 12 → GM-000012', () => {
    expect(maDon(12)).toBe('GM-000012');
  });

  it('Đơn cũ / đơn mới không ghi trạng thái → mặc định moi', async () => {
    const kq = await layPool().query(
      `INSERT INTO don_hang (ma_goi, kg_uoc, khu_vuc, gio_nhan, gio_giao, sdt, kg_tinh, tien_giat, phu_phi, phi_giao, tong)
       VALUES ('tieu-chuan', 5, 'Quận 1', now(), now(), '+84900000000', 5, 125000, 0, 15000, 140000) RETURNING trang_thai`,
    );
    expect(kq.rows[0].trang_thai).toBe('moi');
  });

  it('Q7 (lọc): ?trang-thai=dang-giat chỉ trả đơn dang-giat', async () => {
    const idGiat = await chenDonThu('dang-giat');
    await chenDonThu('moi');
    const ds = await layDanhSachDon('dang-giat');
    expect(ds.length).toBeGreaterThan(0);
    expect(ds.every((d) => d.trangThai === 'dang-giat')).toBe(true);
    expect(ds.some((d) => d.id === idGiat)).toBe(true);
  });

  it('Q7 (thứ tự): đơn mới nhất lên trước — đơn chèn sau đứng trước đơn chèn trước, cả danh sách giảm dần', async () => {
    // Không kiểm "ds[0] là đơn của mình": các file test chạy song song cũng chèn đơn cùng lúc.
    const idCu = await chenDonThu('moi');
    const idMoi = await chenDonThu('moi');
    const ds = await layDanhSachDon();
    const viTriMoi = ds.findIndex((d) => d.id === idMoi);
    const viTriCu = ds.findIndex((d) => d.id === idCu);
    expect(viTriMoi).toBeGreaterThanOrEqual(0); // ASC + LIMIT 100 sẽ cắt mất đơn mới → -1
    expect(viTriMoi).toBeLessThan(viTriCu);
    for (let i = 1; i < ds.length; i++) {
      expect(ds[i - 1].taoLuc.getTime()).toBeGreaterThanOrEqual(ds[i].taoLuc.getTime());
    }
  });

  it('Q8: moi → da-nhan lưu vào DB', async () => {
    const id = await chenDonThu('moi');
    expect(await doiTrangThai(id, 'da-nhan')).toEqual({ ok: true, tu: 'moi', den: 'da-nhan' });
    expect(await trangThaiTrongDb(id)).toBe('da-nhan');
  });

  it('Q9: xong → moi bị chặn, DB không đổi', async () => {
    const id = await chenDonThu('xong');
    expect(await doiTrangThai(id, 'moi')).toMatchObject({ ok: false, ma: 'sai-luat' });
    expect(await trangThaiTrongDb(id)).toBe('xong');
  });

  it('Bài 5: đơn cho-xac-thuc không hiện (cả khi lọc đúng trạng thái đó) và không đổi được', async () => {
    const id = await chenDonThu('cho-xac-thuc');
    expect((await layDanhSachDon()).some((d) => d.id === id)).toBe(false);
    expect(await layDanhSachDon('cho-xac-thuc')).toEqual([]);
    expect(await doiTrangThai(id, 'moi')).toEqual({ ok: false, ma: 'khong-co' });
    expect(await trangThaiTrongDb(id)).toBe('cho-xac-thuc');
  });

  it('Đơn không có → khong-co', async () => {
    expect(await doiTrangThai(2_000_000_000, 'da-nhan')).toEqual({ ok: false, ma: 'khong-co' });
  });

  it('2 nhân viên cùng bấm "Đã nhận đồ" trên 1 đơn → chỉ 1 người thành công, người kia bị từ chối', async () => {
    const id = await chenDonThu('moi');
    const [a, b] = await Promise.all([doiTrangThai(id, 'da-nhan'), doiTrangThai(id, 'da-nhan')]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    expect(await trangThaiTrongDb(id)).toBe('da-nhan');
  });
});
