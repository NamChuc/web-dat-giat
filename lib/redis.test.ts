// Ca R1–R2: đường ống tới Redis (máy dev: docker compose up -d trước; CI: service redis).
import { afterAll, describe, expect, it } from 'vitest';
import { dongRedis, layRedis, LoiRedis, noiRedis } from '@/lib/redis';

afterAll(dongRedis);

describe('kết nối Redis', () => {
  it('R1: PING trả PONG, ghi rồi đọc lại được khóa có hạn', async () => {
    const r = await layRedis();
    expect(await r.ping()).toBe('PONG');
    await r.set('thu:r1', 'ok', { EX: 10 });
    expect(await r.get('thu:r1')).toBe('ok');
    expect(await r.ttl('thu:r1')).toBeGreaterThan(0);
    await r.del('thu:r1');
  });

  it('R2: cổng không có Redis → LoiRedis trong khoảng thời gian chờ, không treo', async () => {
    const batDau = Date.now();
    await expect(noiRedis('redis://localhost:6390', 500)).rejects.toBeInstanceOf(LoiRedis);
    expect(Date.now() - batDau).toBeLessThan(2000);
  });
});
