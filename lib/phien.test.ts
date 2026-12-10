// Ca P1–P3: phiên trong Redis (lib/phien.ts). Em (Claude) viết sẵn; anh viết phien.ts cho tới khi xanh hết.
// Cần Redis đang chạy (máy anh: docker compose up -d; CI: service redis).
import { afterAll, describe, expect, it } from 'vitest';
import { dongRedis, layRedis } from '@/lib/redis';
import { docPhien, HAN_PHIEN_GIAY, khoaPhien, taoPhien, xoaPhien } from '@/lib/phien';

afterAll(dongRedis);

describe('phiên đăng nhập', () => {
  it('P1 (Q4): taoPhien → idPhien 43 ký tự base64url, Redis giữ id nhân viên, hạn ≈ 8 giờ', async () => {
    const id = await taoPhien(7);
    expect(id).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const r = await layRedis();
    expect(await r.get(khoaPhien(id))).toBe('7');
    const conLai = await r.ttl(khoaPhien(id));
    expect(conLai).toBeGreaterThan(HAN_PHIEN_GIAY - 10);
    expect(conLai).toBeLessThanOrEqual(HAN_PHIEN_GIAY);
    expect(await docPhien(id)).toBe(7);
    await r.del(khoaPhien(id));
  });

  it('P2: 2 lần taoPhien → 2 id khác nhau; id lạ → docPhien trả null', async () => {
    const a = await taoPhien(1);
    const b = await taoPhien(1);
    expect(a).not.toBe(b);
    expect(await docPhien('khong-co-phien-nay')).toBeNull();
    await xoaPhien(a);
    await xoaPhien(b);
  });

  it('P3 (Q5, Q6): xoaPhien → khóa mất, docPhien trả null; xóa phiên không có cũng không lỗi', async () => {
    const id = await taoPhien(3);
    await xoaPhien(id);
    expect(await (await layRedis()).exists(khoaPhien(id))).toBe(0);
    expect(await docPhien(id)).toBeNull();
    await expect(xoaPhien(id)).resolves.toBeUndefined();
  });
});
