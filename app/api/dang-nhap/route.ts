/**
 * POST /api/dang-nhap — nhân viên đăng nhập (bài 4, PR B). ANH VIẾT phần TODO b5 (tầng 1).
 *
 * Nhận JSON: { tenDangNhap: string, matKhau: string }
 * Trả:
 *   200 { ten } + cookie "phien"                — đúng (ca Q3, Q4)
 *   400 { loi: 'Thiếu tên đăng nhập hoặc mật khẩu' }
 *   401 { loi: CAU_SAI }                         — sai mật khẩu HOẶC không có tên: CÙNG một câu (ca Q2, Q2b)
 *   429 { loi: 'Nhập sai quá nhiều lần, thử lại sau 15 phút' } — đang bị khóa, KỂ CẢ khi lần này đúng (ca Q11)
 *   503 { loi: 'Hệ thống đang bận, vui lòng thử lại sau' }    — Redis hoặc Postgres lỗi (ca Q12)
 *
 * Ca thử: app/api/dang-nhap/route.test.ts — chạy: npx vitest run app/api/dang-nhap
 * Làm b5 SAU khi b1 (bảng), b2 (mật khẩu), b3 (phiên), b4 (đếm sai) đã xanh.
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { layPool } from '@/db/ket-noi';            // hoặc layDb + nhanVien nếu anh muốn dùng Drizzle như bài 3
 * import { kiemMatKhau } from '@/lib/mat-khau';
 * import { HAN_PHIEN_GIAY, taoPhien, TEN_COOKIE } from '@/lib/phien';
 * import { biKhoa, ghiSai, xoaSai } from '@/lib/dem-sai';
 * import { LoiRedis } from '@/lib/redis';
 */
import { NextResponse, type NextRequest } from 'next/server';

const CAU_SAI = 'Sai tên đăng nhập hoặc mật khẩu';
const CAU_KHOA = 'Nhập sai quá nhiều lần, thử lại sau 15 phút';
const CAU_BAN = 'Hệ thống đang bận, vui lòng thử lại sau';

export async function POST(request: NextRequest): Promise<Response> {
  // (em viết sẵn) đọc JSON, thiếu ô → 400
  let tenDangNhap = '';
  let matKhau = '';
  try {
    const body = await request.json();
    tenDangNhap = typeof body?.tenDangNhap === 'string' ? body.tenDangNhap.trim() : '';
    matKhau = typeof body?.matKhau === 'string' ? body.matKhau : '';
  } catch {
    return NextResponse.json({ loi: 'Dữ liệu gửi sai (không phải JSON)' }, { status: 400 });
  }
  if (!tenDangNhap || !matKhau) {
    return NextResponse.json({ loi: 'Thiếu tên đăng nhập hoặc mật khẩu' }, { status: 400 });
  }

  try {
    // TODO b5a: tên đang bị khóa (biKhoa) → 429 CAU_KHOA. Kiểm TRƯỚC khi xem mật khẩu.
    // TODO b5b: lấy id + mat_khau_bam của nhân viên theo tenDangNhap.
    //           Dùng tham số ($1 với layPool().query, hoặc eq() với Drizzle) — KHÔNG nối chuỗi vào câu SQL (chống SQL injection).
    // TODO b5c: không có dòng nào HOẶC kiemMatKhau sai → ghiSai(tenDangNhap) → 401 CAU_SAI
    // TODO b5d: đúng → xoaSai(tenDangNhap), rồi idPhien = await taoPhien(id)
    // TODO b5e: tạo NextResponse.json({ ten: tenDangNhap }) rồi đặt cookie TEN_COOKIE = idPhien trên response đó:
    //           httpOnly (JS trên trang không đọc được) · sameSite 'lax' · secure chỉ khi NODE_ENV === 'production'
    //           · path '/' · maxAge HAN_PHIEN_GIAY. Cách đặt: docs node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-response.md mục cookies
    return NextResponse.json({ loi: `Chưa viết — TODO b5 (${CAU_SAI.length}, ${CAU_KHOA.length})` }, { status: 501 });
  } catch (loi) {
    // TODO b5f: ghi lỗi gốc bằng console.error, trả 503 CAU_BAN (Redis tắt → LoiRedis; Postgres tắt → lỗi pg)
    console.error('[dang-nhap]', loi);
    return NextResponse.json({ loi: CAU_BAN }, { status: 500 });
  }
}
