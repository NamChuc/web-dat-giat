import { afterAll, describe, expect, it } from 'vitest';
import { dongKetNoi } from '@/db/ket-noi';
import { dongRedis, layRedis } from '@/lib/redis';
import { POST } from './route';

afterAll(async () => {
  await dongKetNoi();
  await dongRedis();
});

function guiKemIp(body: Record<string, unknown>, ip?: string, xffGia?: string): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (ip) headers['cf-connecting-ip'] = ip;
  if (xffGia) headers['x-forwarded-for'] = xffGia;
  return POST(
    new Request('http://localhost/api/don-hang', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }),
  );
}

describe('Bài 11 — Bảo mật POST /api/don-hang (K7c, K8b)', () => {
  it('K7c: ghiChu quá 500 ký tự → 400', async () => {
    const res = await guiKemIp({
      sdt: '0901234567',
      ghiChu: 'a'.repeat(501),
    });
    expect(res.status).toBe(400);
    const kq = await res.json();
    expect(kq.loi).toContain('500');
  });

  it('K7c: ghiChu không phải chuỗi → 400', async () => {
    const res = await guiKemIp({
      sdt: '0901234567',
      ghiChu: 12345,
    });
    expect(res.status).toBe(400);
  });

  it('K8b: quá 10 lần/15 phút cùng IP → lần 11 trả 429', async () => {
    const ipThu = `203.0.113.${Math.floor(Math.random() * 200) + 20}`;
    const r = await layRedis();
    await r.del(`gh-ip:don-hang:${ipThu}`);

    for (let i = 1; i <= 10; i++) {
      // Kể cả khi mỗi lần gửi giả 1 X-Forwarded-For khác nhau, vẫn phải tính theo CF-Connecting-IP thật
      const res = await guiKemIp({ sdt: 'sai' }, ipThu, `198.51.100.${i}`);
      expect(res.status).toBe(400);
    }
    const lan11 = await guiKemIp({ sdt: 'sai' }, ipThu, '198.51.100.99');
    expect(lan11.status).toBe(429);

    await r.del(`gh-ip:don-hang:${ipThu}`);
  });
});
