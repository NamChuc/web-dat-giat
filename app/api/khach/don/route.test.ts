/**
 * Ca thử API GET /api/khach/don (bài 5, PR B). Em (Claude) viết sẵn; anh viết route.ts (TODO c1–c4)
 * + lib/don-khach.ts (f2 docPhienKhach, d1 layDonCuaKhach) cho tới khi xanh hết.
 * Cần Postgres + Redis đang chạy. Test tự ghi phiên khách thẳng vào Redis (không cần qua OTP) và tự xóa đơn nó tạo.
 */
import { randomBytes } from 'node:crypto';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { dongKetNoi, layPool } from '@/db/ket-noi';
import { dongRedis, layRedis, LoiRedis } from '@/lib/redis';
import { khoaPhien } from '@/lib/phien';
import { maDon } from '@/lib/don-quan-tri';
import { docPhienKhach, khoaPhienKhach, TEN_COOKIE_KHACH, type DanhSachDonKhach } from '@/lib/don-khach';
import { GET } from './route';

vi.mock('@/lib/don-khach', async (layGoc) => {
  const goc = await layGoc<typeof import('@/lib/don-khach')>();
  return { ...goc, docPhienKhach: vi.fn(goc.docPhienKhach) };
});

const sdtDaDung: string[] = [];
const khoaDaGhi: string[] = [];
afterAll(async () => {
  await layPool().query('DELETE FROM don_hang WHERE sdt = ANY($1)', [sdtDaDung]);
  if (khoaDaGhi.length) await (await layRedis()).del(khoaDaGhi);
  await dongRedis();
  await dongKetNoi();
});

const so7 = () => String(Math.floor(Math.random() * 1e7)).padStart(7, '0');
function sdtMoi(): string {
  const sdt = `+8490${so7()}`;
  sdtDaDung.push(sdt);
  return sdt;
}

async function chenDon(sdt: string, trangThai: string, phutTruoc = 0): Promise<number> {
  const kq = await layPool().query(
    `INSERT INTO don_hang (ma_goi, kg_uoc, khu_vuc, gio_nhan, gio_giao, sdt, kg_tinh, tien_giat, phu_phi, phi_giao, tong, trang_thai, tao_luc)
     VALUES ('tieu-chuan', 5, 'Quận 1', now() + interval '1 day', now() + interval '2 days', $1, 5, 125000, 0, 15000, 140000, $2,
             now() - make_interval(mins => $3))
     RETURNING id`,
    [sdt, trangThai, phutTruoc],
  );
  return kq.rows[0].id;
}

/** Ghi thẳng 1 phiên khách vào Redis (giống f1 làm sau khi nhập đúng OTP) → trả idPhien */
async function moPhienKhach(sdt: string): Promise<string> {
  const id = randomBytes(32).toString('base64url');
  await (await layRedis()).set(khoaPhienKhach(id), sdt, { EX: 60 });
  khoaDaGhi.push(khoaPhienKhach(id));
  return id;
}

function goi(cookie?: string): Promise<Response> {
  return GET(new NextRequest('http://localhost/api/khach/don', { headers: cookie ? { cookie } : {} }));
}

describe('GET /api/khach/don', () => {
  it('O8: đúng đơn của khách A, mới nhất trước, đủ trường; KHÔNG có đơn của B; bỏ đơn chờ quá 30 phút (O7)', async () => {
    const a = sdtMoi();
    const b = sdtMoi();
    const idMoi10 = await chenDon(a, 'moi', 10);
    const idDaNhan5 = await chenDon(a, 'da-nhan', 5);
    const idCho0 = await chenDon(a, 'cho-xac-thuc', 0); // chờ OTP, còn trong 30 phút → vẫn hiện
    await chenDon(a, 'cho-xac-thuc', 31); // quá 30 phút → coi như hủy, KHÔNG hiện
    await chenDon(b, 'moi', 1);

    const res = await goi(`${TEN_COOKIE_KHACH}=${await moPhienKhach(a)}`);
    expect(res.status).toBe(200);
    const kq: DanhSachDonKhach = await res.json();
    expect(kq.sdt).toBe(a);
    expect(kq.don.map((d) => d.maDon)).toEqual([maDon(idCho0), maDon(idDaNhan5), maDon(idMoi10)]);
    expect(kq.don.map((d) => d.trangThai)).toEqual(['cho-xac-thuc', 'da-nhan', 'moi']);

    const d = kq.don[2];
    expect(d).toMatchObject({ maGoi: 'tieu-chuan', kgTinh: 5, tong: 140000 });
    for (const t of [d.taoLuc, d.gioNhan, d.gioGiao]) {
      expect(typeof t).toBe('string');
      expect(Number.isNaN(Date.parse(t))).toBe(false);
    }
    expect(JSON.stringify(kq)).not.toContain(b);
  });

  it('Khách chưa có đơn nào → 200, danh sách rỗng', async () => {
    const res = await goi(`${TEN_COOKIE_KHACH}=${await moPhienKhach(sdtMoi())}`);
    expect(res.status).toBe(200);
    expect((await res.json()).don).toEqual([]);
  });

  it('O10: không có cookie → 401', async () => {
    const res = await goi();
    expect(res.status).toBe(401);
    expect((await res.json()).loi).toBeTruthy();
  });

  it('O10: cookie phiên NHÂN VIÊN (phien=…) → 401, kể cả đem id phiên nhân viên đặt vào cookie phien-khach', async () => {
    const idNv = randomBytes(32).toString('base64url');
    await (await layRedis()).set(khoaPhien(idNv), '1', { EX: 60 });
    khoaDaGhi.push(khoaPhien(idNv));
    expect((await goi(`phien=${idNv}`)).status).toBe(401);
    expect((await goi(`${TEN_COOKIE_KHACH}=${idNv}`)).status).toBe(401);
  });

  it('O11: xóa phien-khach:<id> trong Redis → 401 (dù trình duyệt vẫn giữ cookie)', async () => {
    const id = await moPhienKhach(sdtMoi());
    expect((await goi(`${TEN_COOKIE_KHACH}=${id}`)).status).toBe(200);
    await (await layRedis()).del(khoaPhienKhach(id));
    expect((await goi(`${TEN_COOKIE_KHACH}=${id}`)).status).toBe(401);
  });

  it('Redis lỗi → 503 "Hệ thống đang bận", không lộ lỗi nội bộ', async () => {
    vi.mocked(docPhienKhach).mockRejectedValueOnce(new LoiRedis('Redis không kết nối được (giả trong test)'));
    const res = await goi(`${TEN_COOKIE_KHACH}=abc`);
    expect(res.status).toBe(503);
    const kq = await res.json();
    expect(kq.loi).toContain('Hệ thống đang bận');
    expect(JSON.stringify(kq)).not.toMatch(/Redis/i);
  });
});
