/**
 * POST /api/otp/xac-nhan — khách nhập mã OTP (bài 5, PR B). ANH VIẾT phần TODO b (tầng 1).
 * Ai gọi: ô nhập mã (app/o-nhap-otp.tsx) ở /dat-hang và /don-cua-toi.
 *
 * Nhận JSON: { sdt: string, ma: string }
 * Trả:
 *   200 { ok: true } + cookie "phien-khach"  — mã đúng: đơn chờ ≤ 30 phút của sdt → 'moi' (O2, O7) + mở phiên khách 30 phút
 *   400 { loi }                              — SĐT sai, hoặc mã sai / đã hủy / hết hạn: câu lấy từ cauBaoKiem (O3, O4, O5)
 *   503 { loi: CAU_BAN }                     — Redis hoặc Postgres lỗi
 *
 * Ca thử: app/api/otp/xac-nhan/route.test.ts — chạy: npx vitest run app/api/otp/xac-nhan
 * Làm SAU khi f1 (taoPhienKhach) và d2 (xacNhanDonCho) trong lib/don-khach.ts đã viết.
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { chuanHoaSdt } from '@/lib/sdt';
 * import { cauBaoKiem, kiemMa } from '@/lib/otp';
 * import { HAN_PHIEN_KHACH_GIAY, taoPhienKhach, TEN_COOKIE_KHACH, xacNhanDonCho } from '@/lib/don-khach';
 */
import { chuanHoaSdt } from '@/lib/sdt';
import { cauBaoKiem, kiemMa } from '@/lib/otp';
import { HAN_PHIEN_KHACH_GIAY, taoPhienKhach, TEN_COOKIE_KHACH, xacNhanDonCho } from '@/lib/don-khach';
import { NextResponse, type NextRequest } from 'next/server';

const CAU_BAN = 'Hệ thống đang bận, vui lòng thử lại sau';

export async function POST(request: NextRequest): Promise<Response> {
  // (em viết sẵn) đọc JSON
  let sdtGui: unknown;
  let maGui: unknown;
  try {
    const body = await request.json();
    sdtGui = body?.sdt;
    maGui = body?.ma;
  } catch {
    return NextResponse.json({ loi: 'Dữ liệu gửi sai (không phải JSON)' }, { status: 400 });
  }

  // TODO b1: chuẩn hóa sdt như a1 (null → 400 'SĐT không hợp lệ'); ma không phải chuỗi → coi như '' (kiemMa sẽ báo sai)
  const sdt = typeof sdtGui === 'string' ? chuanHoaSdt(sdtGui) : null;
  const ma = typeof maGui === 'string' ? maGui : '';
  if (!sdt) {
    return NextResponse.json({ loi: 'SĐT không hợp lệ' }, { status: 400 });
  }
  // TODO b2: try { kq = await kiemMa(sdt, ma) }: kq.ok false → 400 { loi: cauBaoKiem(kq) }
  //          (TypeScript tự hiểu trong nhánh kq.ok === false thì kq đúng kiểu cauBaoKiem cần)
  let kq;
  try {
    kq = await kiemMa(sdt, ma);
  } catch (lỗi) {
    console.error('Lỗi khi kiểm tra mã OTP:', lỗi);
    return NextResponse.json({ loi: CAU_BAN }, { status: 503 });
  }
  if (!kq.ok) {
    return NextResponse.json({ loi: cauBaoKiem(kq) }, { status: 400 });
  }
  // TODO b3: mã đúng → await xacNhanDonCho(sdt)
  try {
    await xacNhanDonCho(sdt);
    // TODO b4: idPhien = await taoPhienKhach(sdt); res = NextResponse.json({ ok: true });
    //          đặt cookie TEN_COOKIE_KHACH = idPhien trên res, GIỐNG HỆT cookie nhân viên anh viết ở app/api/dang-nhap/route.ts (b5e)
    //          chỉ khác maxAge = HAN_PHIEN_KHACH_GIAY. Trả res.
    const idPhien = await taoPhienKhach(sdt);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(TEN_COOKIE_KHACH, idPhien, { maxAge: HAN_PHIEN_KHACH_GIAY, httpOnly: true, path: '/' ,sameSite: 'lax', secure: process.env.NODE_ENV === 'production',});
    return res;
  } catch (lỗi) {
    console.error('Lỗi khi xác nhận đơn chờ:', lỗi);
    return NextResponse.json({ loi: CAU_BAN }, { status: 503 });
  }
}
