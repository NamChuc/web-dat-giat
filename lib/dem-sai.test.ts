// Ca S1–S3: đếm lần nhập sai (lib/dem-sai.ts). Em (Claude) viết sẵn; anh viết dem-sai.ts cho tới khi xanh hết.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { dongRedis, layRedis } from '@/lib/redis';
import { biKhoa, ghiSai, KHOA_GIAY, khoaSai, SO_LAN_TOI_DA, xoaSai } from '@/lib/dem-sai';

const TEN = 'nv-test-dem-sai';

beforeEach(async () => {
  await (await layRedis()).del(khoaSai(TEN));
});
afterAll(async () => {
  await (await layRedis()).del(khoaSai(TEN));
  await dongRedis();
});

describe('đếm lần nhập sai', () => {
  it('S1: sai 4 lần → chưa khóa; lần thứ 5 → khóa', async () => {
    expect(await biKhoa(TEN)).toBe(false);
    for (let i = 1; i < SO_LAN_TOI_DA; i++) await ghiSai(TEN);
    expect(await biKhoa(TEN)).toBe(false);
    await ghiSai(TEN);
    expect(await biKhoa(TEN)).toBe(true);
  });

  it('S2: hạn khóa đếm ≈ 15 phút, tính từ lần sai ĐẦU (lần sai sau không kéo dài)', async () => {
    const r = await layRedis();
    await ghiSai(TEN);
    await r.expire(khoaSai(TEN), 100); // giả như đã trôi qua gần 15 phút
    await ghiSai(TEN);
    const conLai = await r.ttl(khoaSai(TEN));
    expect(conLai).toBeGreaterThan(0);
    expect(conLai).toBeLessThanOrEqual(100);
    expect(KHOA_GIAY).toBe(900);
  });

  it('S3: xoaSai → hết khóa ngay', async () => {
    for (let i = 0; i < SO_LAN_TOI_DA; i++) await ghiSai(TEN);
    expect(await biKhoa(TEN)).toBe(true);
    await xoaSai(TEN);
    expect(await biKhoa(TEN)).toBe(false);
  });
});
