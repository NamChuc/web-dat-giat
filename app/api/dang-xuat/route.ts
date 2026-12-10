/**
 * POST /api/dang-xuat — nhân viên đăng xuất (bài 4, PR B). ANH VIẾT phần TODO b6 (tầng 1).
 *
 * Trả 200 { ok: true } kể cả khi không có cookie / phiên đã hết (đăng xuất 2 lần không lỗi).
 * Phải làm CẢ 2 việc (ca Q5): xóa khóa phien:<id> trong Redis + bảo trình duyệt xóa cookie.
 * Chỉ xóa cookie mà quên Redis → ai chép được cookie cũ vẫn dùng tiếp tới hết 8 giờ.
 *
 * Ca thử: app/api/dang-xuat/route.test.ts — chạy: npx vitest run app/api/dang-xuat
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { TEN_COOKIE, xoaPhien } from '@/lib/phien';
 * import { LoiRedis } from '@/lib/redis';
 */
import { TEN_COOKIE, xoaPhien } from '@/lib/phien';
import { LoiRedis } from '@/lib/redis';
import { NextResponse, type NextRequest } from 'next/server';

export async function POST(request: NextRequest): Promise<Response> {
  // TODO b6a: idPhien = request.cookies.get(TEN_COOKIE)?.value
  const idPhien = request.cookies.get(TEN_COOKIE)?.value;
  // TODO b6b: có idPhien → await xoaPhien(idPhien). Redis lỗi → console.error + 503 'Hệ thống đang bận, vui lòng thử lại sau'
  if (idPhien) {
    try {
      await xoaPhien(idPhien);
    } catch (loi) {
      if (loi instanceof LoiRedis) {
        console.error('[dang-xuat]', loi);
        return NextResponse.json(
          { loi: 'Hệ thống đang bận, vui lòng thử lại sau' },
          { status: 503 },
        );
      }
      throw loi; 
    }
  }
  // TODO b6c: res = NextResponse.json({ ok: true }); res.cookies.delete(TEN_COOKIE); return res
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(TEN_COOKIE);
  return res;
} 
