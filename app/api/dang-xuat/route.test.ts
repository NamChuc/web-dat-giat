// Ca Q5: API POST /api/dang-xuat (bài 4, PR B). Em (Claude) viết sẵn; anh viết route.ts cho tới khi xanh hết.
import { afterAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { dongRedis, layRedis } from '@/lib/redis';
import { khoaPhien, taoPhien } from '@/lib/phien';
import { POST } from './route';

afterAll(dongRedis);

function gui(cookie?: string): Promise<Response> {
  return POST(
    new NextRequest('http://localhost/api/dang-xuat', {
      method: 'POST',
      headers: cookie ? { Cookie: cookie } : {},
    }),
  );
}

describe('POST /api/dang-xuat', () => {
  it('Q5: có phiên → 200, khóa Redis bị xóa, trình duyệt được bảo xóa cookie phien', async () => {
    const id = await taoPhien(5);
    const res = await gui(`phien=${id}`);
    expect(res.status).toBe(200);
    expect(await (await layRedis()).exists(khoaPhien(id))).toBe(0);
    const dong = res.headers.getSetCookie().find((d) => d.startsWith('phien='));
    expect(dong).toBeDefined();
    // Xóa cookie = gửi lại cookie rỗng đã hết hạn (Max-Age=0 hoặc Expires năm 1970)
    expect(dong).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  });

  it('Không có cookie / phiên đã hết → vẫn 200 (đăng xuất 2 lần không lỗi)', async () => {
    expect((await gui()).status).toBe(200);
    expect((await gui('phien=phien-da-het-han')).status).toBe(200);
  });
});
