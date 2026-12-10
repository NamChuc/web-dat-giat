/**
 * GET /api/khach/don — danh sách đơn của khách đang có phiên (bài 5, PR B). ANH VIẾT phần TODO c (tầng 1).
 * Ai gọi: trang /don-cua-toi lúc mở trang và sau khi nhập đúng OTP.
 *
 * Trả:
 *   200 DanhSachDonKhach { sdt, don: [...] }  — mới nhất trước, chỉ đơn của SĐT trong phiên (O8, O9)
 *   401 { loi: CAU_HET_PHIEN }               — không có cookie phien-khach, hoặc khóa Redis đã hết/bị xóa (O10, O11)
 *                                              Cookie `phien` của NHÂN VIÊN không mở được API này (O10)
 *   503 { loi: CAU_BAN }                     — Redis hoặc Postgres lỗi
 *
 * Ca thử: app/api/khach/don/route.test.ts — chạy: npx vitest run app/api/khach/don
 * Làm SAU khi f2 (docPhienKhach) và d1 (layDonCuaKhach) trong lib/don-khach.ts đã viết.
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { docPhienKhach, layDonCuaKhach, TEN_COOKIE_KHACH, type DanhSachDonKhach } from '@/lib/don-khach';
 */
import { NextResponse, type NextRequest } from 'next/server';

const CAU_HET_PHIEN = 'Phiên đã hết, vui lòng nhập lại SĐT';
const CAU_BAN = 'Hệ thống đang bận, vui lòng thử lại sau';

export async function GET(request: NextRequest): Promise<Response> {
  // TODO c1: idPhien = request.cookies.get(TEN_COOKIE_KHACH)?.value; không có → 401 CAU_HET_PHIEN
  // TODO c2: try { sdt = await docPhienKhach(idPhien) }: null → 401 CAU_HET_PHIEN
  // TODO c3: don = await layDonCuaKhach(sdt); trả 200 { sdt, don } (gán kiểu DanhSachDonKhach cho chắc đúng hợp đồng)
  // TODO c4: catch → console.error(lỗi gốc) rồi 503 CAU_BAN
  return NextResponse.json(
    { loi: `Chưa viết — TODO c1–c4 (${request.cookies.size}, ${CAU_HET_PHIEN.length}, ${CAU_BAN.length})` },
    { status: 501 },
  );
}
