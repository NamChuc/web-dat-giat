/**
 * Ca thử API POST /api/otp/xac-nhan (bài 5, PR B). Em (Claude) viết sẵn; anh viết route.ts (TODO b1–b5)
 * + lib/don-khach.ts (f1 taoPhienKhach, d2 xacNhanDonCho) cho tới khi xanh hết.
 * Cần Postgres + Redis đang chạy (docker compose up -d) và DB đã migrate (cột trang_thai — bài 4).
 * Mỗi ca 1 SĐT ngẫu nhiên; test tự xóa các đơn nó tạo.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { dongKetNoi, layPool } from '@/db/ket-noi';
import { dongRedis, layRedis, LoiRedis } from '@/lib/redis';
import { docSmsGia } from '@/lib/sms-gia';
import { guiMa, khoaOtp, kiemMa } from '@/lib/otp';
import { HAN_PHIEN_KHACH_GIAY, khoaPhienKhach, TEN_COOKIE_KHACH } from '@/lib/don-khach';
import { POST } from './route';

vi.mock('@/lib/otp', async (layGoc) => {
  const goc = await layGoc<typeof import('@/lib/otp')>();
  return { ...goc, kiemMa: vi.fn(goc.kiemMa) };
});

const sdtDaDung: string[] = [];
beforeAll(() => {
  process.env.OTP_BI_MAT ??= 'bi-mat-chi-de-test';
});
afterAll(async () => {
  await layPool().query('DELETE FROM don_hang WHERE sdt = ANY($1)', [sdtDaDung]);
  await dongRedis();
  await dongKetNoi();
});

const so7 = () => String(Math.floor(Math.random() * 1e7)).padStart(7, '0');
function sdtMoi(): string {
  const sdt = `+8490${so7()}`;
  sdtDaDung.push(sdt);
  return sdt;
}

/** Thêm 1 đơn thẳng vào DB (không qua API) — tạo cách đây `phutTruoc` phút */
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

async function trangThaiDon(id: number): Promise<string> {
  return (await layPool().query('SELECT trang_thai FROM don_hang WHERE id = $1', [id])).rows[0].trang_thai;
}

/** Gửi mã cho sdt rồi đọc mã trong SMS giả (giống khách đọc tin nhắn) */
async function layMa(sdt: string): Promise<string> {
  expect(await guiMa(sdt)).toEqual({ ok: true });
  const ma = (await docSmsGia()).find((t) => t.sdt === sdt)?.noiDung.match(/\b\d{6}\b/)?.[0];
  if (!ma) throw new Error(`Không thấy SMS cho ${sdt}`);
  return ma;
}
const maSai = (dung: string) => (dung === '000000' ? '111111' : '000000');

function gui(body: unknown): Promise<Response> {
  return POST(
    new NextRequest('http://localhost/api/otp/xac-nhan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

/** Dòng Set-Cookie của cookie phiên khách (không có → null) */
function cookieKhach(res: Response): { giaTri: string; dong: string } | null {
  const dong = res.headers.getSetCookie().find((d) => d.startsWith(`${TEN_COOKIE_KHACH}=`));
  if (!dong) return null;
  return { giaTri: dong.split(';')[0].slice(TEN_COOKIE_KHACH.length + 1), dong };
}

describe('POST /api/otp/xac-nhan', () => {
  it('O2: mã đúng → 200, đơn chờ → moi, cookie phien-khach (httpOnly, 30 phút), Redis phien-khach:<id> = sdt, mã bị xóa', async () => {
    const sdt = sdtMoi();
    const id = await chenDon(sdt, 'cho-xac-thuc');
    const ma = await layMa(sdt);

    const res = await gui({ sdt, ma });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(await trangThaiDon(id)).toBe('moi');

    const ck = cookieKhach(res);
    expect(ck).not.toBeNull();
    expect(ck!.dong).toMatch(/HttpOnly/i);
    expect(ck!.dong).toMatch(new RegExp(`Max-Age=${HAN_PHIEN_KHACH_GIAY}`));
    expect(ck!.dong).toMatch(/Path=\//);
    expect(res.headers.getSetCookie().some((d) => d.startsWith('phien='))).toBe(false); // không đụng cookie nhân viên

    const r = await layRedis();
    expect(await r.get(khoaPhienKhach(ck!.giaTri))).toBe(sdt);
    const ttl = await r.ttl(khoaPhienKhach(ck!.giaTri));
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(HAN_PHIEN_KHACH_GIAY);
    expect(await r.exists(khoaOtp(sdt))).toBe(0); // mã dùng 1 lần
  });

  it('O3: mã sai → 400 "Mã không đúng, còn 4 lần", đơn vẫn chờ, không có cookie', async () => {
    const sdt = sdtMoi();
    const id = await chenDon(sdt, 'cho-xac-thuc');
    const ma = await layMa(sdt);
    const res = await gui({ sdt, ma: maSai(ma) });
    expect(res.status).toBe(400);
    expect((await res.json()).loi).toBe('Mã không đúng, còn 4 lần');
    expect(await trangThaiDon(id)).toBe('cho-xac-thuc');
    expect(cookieKhach(res)).toBeNull();
  });

  it('O4: sai 5 lần, lần 6 nhập ĐÚNG mã cũ → vẫn 400 "đã hủy", đơn không đổi', async () => {
    const sdt = sdtMoi();
    const id = await chenDon(sdt, 'cho-xac-thuc');
    const ma = await layMa(sdt);
    for (let i = 0; i < 5; i++) expect((await gui({ sdt, ma: maSai(ma) })).status).toBe(400);
    const res = await gui({ sdt, ma });
    expect(res.status).toBe(400);
    expect((await res.json()).loi).toContain('đã hủy');
    expect(await trangThaiDon(id)).toBe('cho-xac-thuc');
  });

  it('O5: xóa otp:<sdt> (giả hết 5 phút) rồi nhập mã → 400 "hết hạn"', async () => {
    const sdt = sdtMoi();
    await chenDon(sdt, 'cho-xac-thuc');
    const ma = await layMa(sdt);
    await (await layRedis()).del(khoaOtp(sdt));
    const res = await gui({ sdt, ma });
    expect(res.status).toBe(400);
    expect((await res.json()).loi).toContain('hết hạn');
  });

  it('O7: đơn chờ tạo cách đây 31 phút KHÔNG được cứu; đơn chờ 1 phút cùng SĐT thì thành moi', async () => {
    const sdt = sdtMoi();
    const idCu = await chenDon(sdt, 'cho-xac-thuc', 31);
    const idMoi = await chenDon(sdt, 'cho-xac-thuc', 1);
    const ma = await layMa(sdt);
    expect((await gui({ sdt, ma })).status).toBe(200);
    expect(await trangThaiDon(idCu)).toBe('cho-xac-thuc');
    expect(await trangThaiDon(idMoi)).toBe('moi');
  });

  it('Chỉ đơn CHỜ đổi: đơn đang giặt của cùng SĐT giữ nguyên; đơn của SĐT khác giữ nguyên', async () => {
    const sdt = sdtMoi();
    const sdtKhac = sdtMoi();
    const idDangGiat = await chenDon(sdt, 'dang-giat');
    const idKhac = await chenDon(sdtKhac, 'cho-xac-thuc');
    const ma = await layMa(sdt);
    expect((await gui({ sdt, ma })).status).toBe(200);
    expect(await trangThaiDon(idDangGiat)).toBe('dang-giat');
    expect(await trangThaiDon(idKhac)).toBe('cho-xac-thuc');
  });

  it('O9: đơn lưu +84901…, khách gửi "0901…" → coi là cùng khách, đơn thành moi', async () => {
    const sdt = sdtMoi();
    const id = await chenDon(sdt, 'cho-xac-thuc');
    const ma = await layMa(sdt);
    const res = await gui({ sdt: `0${sdt.slice(3)}`, ma });
    expect(res.status).toBe(200);
    expect(await trangThaiDon(id)).toBe('moi');
  });

  it('SĐT sai / không phải JSON → 400', async () => {
    expect((await gui({ sdt: '123', ma: '123456' })).status).toBe(400);
    expect((await gui('khong-phai-json')).status).toBe(400);
  });

  it('Redis lỗi → 503 "Hệ thống đang bận", không lộ lỗi nội bộ', async () => {
    vi.mocked(kiemMa).mockRejectedValueOnce(new LoiRedis('Redis không kết nối được (giả trong test)'));
    const res = await gui({ sdt: sdtMoi(), ma: '123456' });
    expect(res.status).toBe(503);
    const kq = await res.json();
    expect(kq.loi).toContain('Hệ thống đang bận');
    expect(JSON.stringify(kq)).not.toMatch(/Redis/i);
  });
});
