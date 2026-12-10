/**
 * PATCH /api/quan-tri/don-hang/<id> — nhân viên đổi trạng thái 1 đơn (bài 4, PR C).
 * Body: { "trangThai": "da-nhan" }
 *
 * Thứ tự kiểm (giống đăng nhập: ai trước, dữ liệu sau):
 *   1. Có phiên nhân viên không   → không: 401 (ca Q10). Redis lỗi: 503.
 *   2. id + trạng thái gửi lên có hợp lệ không → không: 400
 *   3. Đơn có không               → không: 404
 *   4. Đúng luật chuyển không      → không: 400 (ca Q9)
 *   5. Ghi DB                      → 200 (ca Q8); vừa có người khác đổi: 409; DB lỗi: 503
 *
 * Vì sao không gọi layNhanVien() như trang /quan-tri: hàm đó đọc cookies() của Next, chỉ chạy được trong
 * request thật → test gọi thẳng PATCH sẽ hỏng. Ở đây đọc cookie từ chính `request` (giống app/api/dang-xuat).
 * Ca thử: ./route.test.ts
 */
import { NextResponse, type NextRequest } from 'next/server';
import { docPhien, TEN_COOKIE } from '@/lib/phien';
import { LoiRedis } from '@/lib/redis';
import { doiTrangThai } from '@/lib/don-quan-tri';
import { laTrangThai, TEN_TRANG_THAI } from '@/lib/trang-thai';

const BAN = 'Hệ thống đang bận, vui lòng thử lại sau';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  // 1. Phiên
  const idPhien = request.cookies.get(TEN_COOKIE)?.value;
  let nhanVienId: number | null = null;
  if (idPhien) {
    try {
      nhanVienId = await docPhien(idPhien);
    } catch (loi) {
      if (!(loi instanceof LoiRedis)) throw loi;
      console.error('[doi-trang-thai] Redis', loi);
      return NextResponse.json({ loi: BAN }, { status: 503 });
    }
  }
  if (!nhanVienId) return NextResponse.json({ loi: 'Chưa đăng nhập' }, { status: 401 });

  // 2. Dữ liệu gửi lên
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ loi: 'Mã đơn không hợp lệ' }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ loi: 'Dữ liệu gửi sai (không phải JSON)' }, { status: 400 });
  }
  const den = (body as { trangThai?: unknown } | null)?.trangThai;
  if (!laTrangThai(den)) return NextResponse.json({ loi: 'Trạng thái không hợp lệ' }, { status: 400 });

  // 3–5. Đổi trong DB
  try {
    const kq = await doiTrangThai(id, den);
    if (kq.ok) return NextResponse.json({ id, trangThai: kq.den });
    if (kq.ma === 'khong-co') return NextResponse.json({ loi: 'Không có đơn này' }, { status: 404 });
    if (kq.ma === 'vua-doi') {
      return NextResponse.json({ loi: 'Đơn vừa được người khác đổi, tải lại trang' }, { status: 409 });
    }
    return NextResponse.json(
      { loi: `Không được đổi từ "${TEN_TRANG_THAI[kq.tu] ?? kq.tu}" sang "${TEN_TRANG_THAI[kq.den]}"` },
      { status: 400 },
    );
  } catch (loi) {
    console.error('[doi-trang-thai] DB', loi);
    return NextResponse.json({ loi: BAN }, { status: 503 });
  }
}
