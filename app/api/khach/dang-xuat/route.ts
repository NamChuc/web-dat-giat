/**
 * POST /api/khach/dang-xuat — khách bấm "Thoát / đổi SĐT" ở /don-cua-toi (bài 5b, ca G4). Em viết (tầng 3),
 * chép đúng khuôn POST /api/dang-xuat của nhân viên anh viết ở bài 4.
 *
 * Làm CẢ 2 việc: xóa khóa phien-khach:<id> trong Redis + bảo trình duyệt xóa cookie phien-khach.
 * Chỉ xóa cookie mà quên Redis → ai chép được cookie cũ vẫn xem đơn tới hết 30 phút.
 * Trả 200 { ok: true } kể cả khi không có cookie / phiên đã hết (bấm 2 lần không lỗi). Redis lỗi → 503.
 * Ca thử: app/api/khach/dang-xuat/route.test.ts
 */
import { TEN_COOKIE_KHACH, xoaPhienKhach } from '@/lib/don-khach';
import { LoiRedis } from '@/lib/redis';
import { NextResponse, type NextRequest } from 'next/server';

export async function POST(request: NextRequest): Promise<Response> {
  const idPhien = request.cookies.get(TEN_COOKIE_KHACH)?.value;
  if (idPhien) {
    try {
      await xoaPhienKhach(idPhien);
    } catch (loi) {
      if (loi instanceof LoiRedis) {
        console.error('[khach/dang-xuat]', loi);
        return NextResponse.json({ loi: 'Hệ thống đang bận, vui lòng thử lại sau' }, { status: 503 });
      }
      throw loi;
    }
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(TEN_COOKIE_KHACH);
  return res;
}
