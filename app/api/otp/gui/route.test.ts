/**
 * Ca thử API POST /api/otp/gui (bài 5, PR B). Em (Claude) viết sẵn; anh viết route.ts (TODO a1–a3) cho tới khi xanh hết.
 * Cần Redis đang chạy (docker compose up -d). Mỗi ca 1 SĐT ngẫu nhiên → không giẫm khóa Redis của nhau / của anh.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { dongRedis, layRedis, LoiRedis } from '@/lib/redis';
import { docSmsGia } from '@/lib/sms-gia';
import { CAU_GUI_QUA_NHIEU, guiMa, khoaOtp } from '@/lib/otp';
import { POST } from './route';

// Bọc guiMa bằng vi.fn (vẫn chạy code thật) để 1 ca giả được "Redis lỗi" đúng 1 lần
vi.mock('@/lib/otp', async (layGoc) => {
  const goc = await layGoc<typeof import('@/lib/otp')>();
  return { ...goc, guiMa: vi.fn(goc.guiMa) };
});

beforeAll(() => {
  process.env.OTP_BI_MAT ??= 'bi-mat-chi-de-test';
});
afterAll(dongRedis);

const so7 = () => String(Math.floor(Math.random() * 1e7)).padStart(7, '0');

function gui(body: unknown): Promise<Response> {
  return POST(
    new NextRequest('http://localhost/api/otp/gui', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

const soTinCho = async (sdt: string) => (await docSmsGia()).filter((t) => t.sdt === sdt).length;

describe('POST /api/otp/gui', () => {
  it('SĐT sai / thiếu / không phải JSON → 400, không gửi SMS', async () => {
    expect((await gui({ sdt: '123' })).status).toBe(400);
    expect((await gui({})).status).toBe(400);
    expect((await gui({ sdt: 901234567 })).status).toBe(400); // số, không phải chuỗi
    expect((await gui('khong-phai-json')).status).toBe(400);
    const kq = await (await gui({ sdt: '123' })).json();
    expect(kq.loi).toContain('SĐT');
  });

  it('SĐT đúng → 200 { ok: true }, SMS có mã 6 số, Redis có otp:<sdt>, body KHÔNG chứa mã', async () => {
    const sdt = `+8490${so7()}`;
    const res = await gui({ sdt });
    expect(res.status).toBe(200);
    const kq = await res.json();
    expect(kq).toEqual({ ok: true });
    const tin = (await docSmsGia()).find((t) => t.sdt === sdt);
    expect(tin?.noiDung).toMatch(/\b\d{6}\b/);
    expect(await (await layRedis()).exists(khoaOtp(sdt))).toBe(1);
  });

  it('O9: gửi "0901…" → mã đi tới "+84901…" (API tự chuẩn hóa, không tin trình duyệt)', async () => {
    const duoi = so7();
    expect((await gui({ sdt: `090${duoi}` })).status).toBe(200);
    expect(await soTinCho(`+8490${duoi}`)).toBe(1);
  });

  it('O6: cùng SĐT xin mã lần thứ 4 trong 15 phút → 429, không có SMS thứ 4', async () => {
    const sdt = `+8490${so7()}`;
    for (let i = 1; i <= 3; i++) expect((await gui({ sdt })).status).toBe(200);
    const res = await gui({ sdt });
    expect(res.status).toBe(429);
    expect((await res.json()).loi).toBe(CAU_GUI_QUA_NHIEU);
    expect(await soTinCho(sdt)).toBe(3);
  });

  it('Redis lỗi → 503 "Hệ thống đang bận", không lộ lỗi nội bộ', async () => {
    vi.mocked(guiMa).mockRejectedValueOnce(new LoiRedis('Redis không kết nối được (giả trong test)'));
    const res = await gui({ sdt: `+8490${so7()}` });
    expect(res.status).toBe(503);
    const kq = await res.json();
    expect(kq.loi).toContain('Hệ thống đang bận');
    expect(JSON.stringify(kq)).not.toMatch(/Redis/i);
  });
});
