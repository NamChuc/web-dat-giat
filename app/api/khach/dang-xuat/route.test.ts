// Ca G4: POST /api/khach/dang-xuat (bài 5b). Cùng khuôn ca Q5 của nhân viên.
import { afterAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { dongRedis, layRedis } from '@/lib/redis';
import { khoaPhienKhach, taoPhienKhach } from '@/lib/don-khach';
import { POST } from './route';

afterAll(dongRedis);

function gui(cookie?: string): Promise<Response> {
  return POST(
    new NextRequest('http://localhost/api/khach/dang-xuat', {
      method: 'POST',
      headers: cookie ? { Cookie: cookie } : {},
    }),
  );
}

describe('POST /api/khach/dang-xuat', () => {
  it('G4: có phiên khách → 200, khóa Redis bị xóa, trình duyệt được bảo xóa cookie phien-khach', async () => {
    const id = await taoPhienKhach('+84905555555');
    const res = await gui(`phien-khach=${id}`);
    expect(res.status).toBe(200);
    expect(await (await layRedis()).exists(khoaPhienKhach(id))).toBe(0);
    const dong = res.headers.getSetCookie().find((d) => d.startsWith('phien-khach='));
    expect(dong).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  });

  it('G4: không cookie / phiên đã hết → vẫn 200 (bấm Thoát 2 lần không lỗi)', async () => {
    expect((await gui()).status).toBe(200);
    expect((await gui('phien-khach=da-het-han')).status).toBe(200);
  });

  it('G4: KHÔNG đụng phiên nhân viên (cookie phien giữ nguyên, không bị bảo xóa)', async () => {
    const res = await gui('phien=abc');
    expect(res.headers.getSetCookie().some((d) => d.startsWith('phien='))).toBe(false);
  });
});
