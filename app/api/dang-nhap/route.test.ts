/**
 * Ca thử API POST /api/dang-nhap (bài 4, PR B). Em (Claude) viết sẵn; anh viết route.ts cho tới khi xanh hết.
 * Cần Postgres + Redis đang chạy (docker compose up -d) và đã chạy npm run db:migrate (có bảng nhan_vien — TODO b1).
 * Test tự tạo nhân viên thử 'nv-test-dang-nhap' (không đụng tới nv1 của anh).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { dongKetNoi, layPool } from '@/db/ket-noi';
import { dongRedis, layRedis, LoiRedis } from '@/lib/redis';
import { bamMatKhau } from '@/lib/mat-khau';
import { biKhoa, khoaSai } from '@/lib/dem-sai';
import { HAN_PHIEN_GIAY, khoaPhien } from '@/lib/phien';
import { POST } from './route';

// Bọc biKhoa bằng vi.fn (vẫn chạy code thật của anh) để ca Q12 giả được "Redis lỗi" đúng 1 lần
vi.mock('@/lib/dem-sai', async (layGoc) => {
  const goc = await layGoc<typeof import('@/lib/dem-sai')>();
  return { ...goc, biKhoa: vi.fn(goc.biKhoa) };
});

const TEN = 'nv-test-dang-nhap';
const MK = 'mat-khau-dung-123';
let idNhanVien = 0;

beforeAll(async () => {
  const kq = await layPool().query(
    `INSERT INTO nhan_vien (ten_dang_nhap, mat_khau_bam) VALUES ($1, $2)
     ON CONFLICT (ten_dang_nhap) DO UPDATE SET mat_khau_bam = EXCLUDED.mat_khau_bam RETURNING id`,
    [TEN, await bamMatKhau(MK)],
  );
  idNhanVien = kq.rows[0].id;
});
beforeEach(async () => {
  await (await layRedis()).del(khoaSai(TEN));
});
afterAll(async () => {
  await (await layRedis()).del(khoaSai(TEN));
  await dongRedis();
  await dongKetNoi();
});

function gui(body: unknown): Promise<Response> {
  return POST(
    new NextRequest('http://localhost/api/dang-nhap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

/** Lấy giá trị cookie "phien" trong header Set-Cookie (không có → null) */
function cookiePhien(res: Response): { giaTri: string; dong: string } | null {
  const dong = res.headers.getSetCookie().find((d) => d.startsWith('phien='));
  if (!dong) return null;
  return { giaTri: dong.split(';')[0].slice('phien='.length), dong };
}

describe('POST /api/dang-nhap', () => {
  it('Q2: đúng tên, sai mật khẩu → 401 câu chung, không có cookie, bộ đếm sai = 1', async () => {
    const res = await gui({ tenDangNhap: TEN, matKhau: 'sai-roi' });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ loi: 'Sai tên đăng nhập hoặc mật khẩu' });
    expect(cookiePhien(res)).toBeNull();
    expect(await (await layRedis()).get(khoaSai(TEN))).toBe('1');
  });

  it('Q2b: tên không tồn tại → 401 ĐÚNG câu như Q2', async () => {
    const res = await gui({ tenDangNhap: 'nv-khong-ton-tai-9', matKhau: 'gi-cung-duoc' });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ loi: 'Sai tên đăng nhập hoặc mật khẩu' });
    await (await layRedis()).del(khoaSai('nv-khong-ton-tai-9'));
  });

  it('Q3 + Q4: đúng → 200 { ten }, cookie phien httpOnly/lax/8 giờ, Redis giữ đúng id nhân viên', async () => {
    const res = await gui({ tenDangNhap: TEN, matKhau: MK });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ten: TEN });
    const c = cookiePhien(res);
    expect(c).not.toBeNull();
    expect(c!.dong).toMatch(/HttpOnly/i);
    expect(c!.dong).toMatch(/SameSite=lax/i);
    expect(c!.dong).toMatch(/Path=\//);
    expect(c!.dong).toContain(`Max-Age=${HAN_PHIEN_GIAY}`);
    const r = await layRedis();
    expect(await r.get(khoaPhien(c!.giaTri))).toBe(String(idNhanVien));
    await r.del(khoaPhien(c!.giaTri));
  });

  it('Q11: sai 5 lần, lần 6 nhập ĐÚNG → vẫn 429, không cấp cookie', async () => {
    for (let i = 0; i < 5; i++) expect((await gui({ tenDangNhap: TEN, matKhau: 'sai' })).status).toBe(401);
    const res = await gui({ tenDangNhap: TEN, matKhau: MK });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ loi: 'Nhập sai quá nhiều lần, thử lại sau 15 phút' });
    expect(cookiePhien(res)).toBeNull();
  });

  it('Q11b: hết khóa (xóa sai:<ten>) → đúng thì vào được; đúng thì bộ đếm sai bị xóa', async () => {
    const r = await layRedis();
    await gui({ tenDangNhap: TEN, matKhau: 'sai' });
    await gui({ tenDangNhap: TEN, matKhau: 'sai' });
    const res = await gui({ tenDangNhap: TEN, matKhau: MK });
    expect(res.status).toBe(200);
    expect(await r.exists(khoaSai(TEN))).toBe(0);
    await r.del(khoaPhien(cookiePhien(res)!.giaTri));
  });

  it('Thiếu ô / không phải JSON → 400', async () => {
    expect((await gui({ tenDangNhap: TEN })).status).toBe(400);
    expect((await gui({ tenDangNhap: '  ', matKhau: 'x' })).status).toBe(400);
    expect((await gui('khong-phai-json')).status).toBe(400);
  });

  it('Q12: Redis lỗi → 503 câu dễ hiểu, không lộ lỗi gốc', async () => {
    const imLog = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(biKhoa).mockRejectedValueOnce(new LoiRedis('Redis đang mất kết nối'));
    const res = await gui({ tenDangNhap: TEN, matKhau: MK });
    imLog.mockRestore();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ loi: 'Hệ thống đang bận, vui lòng thử lại sau' });
  });
});
