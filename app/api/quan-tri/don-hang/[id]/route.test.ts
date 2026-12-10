// Ca Q8, Q9, Q10 qua API PATCH /api/quan-tri/don-hang/<id> (bài 4, PR C). Cần Postgres + Redis đang chạy.
import { afterAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { dongKetNoi, layPool } from '@/db/ket-noi';
import { dongRedis } from '@/lib/redis';
import { taoPhien } from '@/lib/phien';
import { PATCH } from './route';

afterAll(async () => {
  await dongKetNoi();
  await dongRedis();
});

async function chenDon(trangThai: string): Promise<number> {
  const kq = await layPool().query(
    `INSERT INTO don_hang (ma_goi, kg_uoc, khu_vuc, gio_nhan, gio_giao, sdt, kg_tinh, tien_giat, phu_phi, phi_giao, tong, trang_thai)
     VALUES ('tieu-chuan', 5, 'Quận 1', now(), now(), '+84900000000', 5, 125000, 0, 15000, 140000, $1) RETURNING id`,
    [trangThai],
  );
  return kq.rows[0].id;
}

async function trangThai(id: number): Promise<string> {
  return (await layPool().query(`SELECT trang_thai FROM don_hang WHERE id = $1`, [id])).rows[0].trang_thai;
}

/** Gửi PATCH như trình duyệt. cookie = undefined → không gửi cookie */
function gui(id: number | string, body: unknown, cookie?: string): Promise<Response> {
  return PATCH(
    new NextRequest(`http://localhost/api/quan-tri/don-hang/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: String(id) }) },
  );
}

describe('PATCH /api/quan-tri/don-hang/[id]', () => {
  it('Q10: không có cookie → 401, DB không đổi', async () => {
    const id = await chenDon('moi');
    expect((await gui(id, { trangThai: 'da-nhan' })).status).toBe(401);
    expect(await trangThai(id)).toBe('moi');
  });

  it('Q10b: cookie có nhưng phiên đã hết (không có trong Redis) → 401', async () => {
    const id = await chenDon('moi');
    expect((await gui(id, { trangThai: 'da-nhan' }, 'phien=phien-da-het-han')).status).toBe(401);
    expect(await trangThai(id)).toBe('moi');
  });

  it('Q8: có phiên, moi → da-nhan → 200, DB đổi', async () => {
    const id = await chenDon('moi');
    const res = await gui(id, { trangThai: 'da-nhan' }, `phien=${await taoPhien(1)}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id, trangThai: 'da-nhan' });
    expect(await trangThai(id)).toBe('da-nhan');
  });

  it('Q9: xong → moi → 400 kèm câu lỗi, DB không đổi', async () => {
    const id = await chenDon('xong');
    const res = await gui(id, { trangThai: 'moi' }, `phien=${await taoPhien(1)}`);
    expect(res.status).toBe(400);
    expect((await res.json()).loi).toContain('Không được đổi');
    expect(await trangThai(id)).toBe('xong');
  });

  it('Trạng thái rác / id rác / không phải JSON → 400', async () => {
    const cookie = `phien=${await taoPhien(1)}`;
    const id = await chenDon('moi');
    expect((await gui(id, { trangThai: 'bay-ba' }, cookie)).status).toBe(400);
    expect((await gui('abc', { trangThai: 'da-nhan' }, cookie)).status).toBe(400);
    expect((await gui(id, 'khong-phai-json', cookie)).status).toBe(400);
    expect(await trangThai(id)).toBe('moi');
  });

  it('Đơn không có → 404', async () => {
    const res = await gui(2_000_000_000, { trangThai: 'da-nhan' }, `phien=${await taoPhien(1)}`);
    expect(res.status).toBe(404);
  });
});
