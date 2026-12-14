// Ca L2/L6: GET /api/suc-khoe (bài 6). Không cần DB/Redis.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

afterEach(() => vi.unstubAllEnvs());

function goi(headers: Record<string, string> = {}): Response {
  return GET(new Request('http://localhost/api/suc-khoe', { headers }));
}

describe('GET /api/suc-khoe', () => {
  it('L2: trả 200 + tên bản trong body và header X-Ban-App', async () => {
    vi.stubEnv('TEN_BAN', 'app2');
    const res = goi();
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Ban-App')).toBe('app2');
    expect((await res.json()).ban).toBe('app2');
  });

  it('không có TEN_BAN (npm run dev) → "dev"', async () => {
    vi.stubEnv('TEN_BAN', undefined as unknown as string);
    expect((await goi().json()).ban).toBe('dev');
  });

  it('L6: ip lấy theo X-Real-IP (nginx ghi đè), không theo phần đầu X-Forwarded-For khách tự bịa', async () => {
    const res = goi({ 'X-Real-IP': '203.0.113.7', 'X-Forwarded-For': '6.6.6.6, 203.0.113.7' });
    expect((await res.json()).ip).toBe('203.0.113.7');
  });

  it('không cho lưu cache (đếm bản ở ca L2 mới đúng)', () => {
    expect(goi().headers.get('Cache-Control')).toBe('no-store');
  });
});
