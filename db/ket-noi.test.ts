// Ca D1: kiểm đường ống tới Postgres còn thông (máy dev: docker compose up -d trước; CI: service postgres).
import { afterAll, describe, expect, it } from 'vitest';
import { dongKetNoi, layPool } from '@/db/ket-noi';

afterAll(dongKetNoi);

describe('kết nối Postgres', () => {
  it('D1: SELECT 1 trả về 1', async () => {
    const kq = await layPool().query('SELECT 1 AS so');
    expect(kq.rows[0].so).toBe(1);
  });
});
