/**
 * POST /api/otp/gui — gửi mã OTP 6 số qua SMS (giả) cho 1 SĐT (bài 5, PR B). ANH VIẾT phần TODO a (tầng 1).
 * Ai gọi: nút "Gửi lại mã" (app/o-nhap-otp.tsx) và bước nhập SĐT ở /don-cua-toi.
 *
 * Nhận JSON: { sdt: string }
 * Trả:
 *   200 { ok: true }                         — đã gửi. KHÔNG trả mã ra đây: mã chỉ đi theo SMS
 *   400 { loi: 'SĐT không hợp lệ' }          — thiếu / sai SĐT
 *   429 { loi: CAU_GUI_QUA_NHIEU }           — SĐT này đã xin quá 3 mã trong 15 phút (ca O6)
 *   503 { loi: CAU_BAN }                     — Redis lỗi
 *
 * Ca thử: app/api/otp/gui/route.test.ts — chạy: npx vitest run app/api/otp/gui
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { chuanHoaSdt } from '@/lib/sdt';
import { ipKhach } from '@/lib/ip-khach';
import { layRedis } from '@/lib/redis';
 * import { CAU_GUI_QUA_NHIEU, guiMa } from '@/lib/otp';
 */
import { chuanHoaSdt } from '@/lib/sdt';
import { ipKhach } from '@/lib/ip-khach';
import { layRedis } from '@/lib/redis';
import { CAU_GUI_QUA_NHIEU, guiMa } from '@/lib/otp';
import { NextResponse, type NextRequest } from 'next/server';

const CAU_BAN = 'Hệ thống đang bận, vui lòng thử lại sau';
const CAU_QUA_NHIEU_IP = 'Gửi quá nhiều yêu cầu từ địa chỉ này, thử lại sau 1 phút';
const GIOI_HAN_IP_PHUT = 5;

/** Bài 10 (W10): giới hạn gửi OTP theo IP thật (CF-Connecting-IP trên Workers), thay limit_req của nginx. */
async function gioiHanIpOtp(headers: Headers): Promise<boolean> {
  const ip = ipKhach(headers);
  if (!ip) return true;
  const r = await layRedis();
  const khoa = `gh-ip:otp-gui:${ip}`;
  const soLan = await r.incr(khoa);
  if (soLan === 1) await r.expire(khoa, 60);
  return soLan <= GIOI_HAN_IP_PHUT;
}

export async function POST(request: NextRequest): Promise<Response> {
  // (em viết sẵn) đọc JSON
  let sdtGui: unknown;
  try {
    sdtGui = (await request.json())?.sdt;
  } catch {
    return NextResponse.json({ loi: 'Dữ liệu gửi sai (không phải JSON)' }, { status: 400 });
  }

  // TODO a1: sdtGui là chuỗi thì chuanHoaSdt(sdtGui); không phải chuỗi / chuẩn hóa ra null → 400 'SĐT không hợp lệ'
  //          (không tin trình duyệt: giao diện đã chuẩn hóa nhưng ai cũng gọi thẳng API bằng curl được)
  const sdt = typeof sdtGui === 'string' ? chuanHoaSdt(sdtGui) : null;
  if (!sdt) {
    return NextResponse.json({ loi: 'SĐT không hợp lệ' }, { status: 400 });
  }
  // TODO a2: try { kq = await guiMa(sdt) }:  kq.ok false → 429 CAU_GUI_QUA_NHIEU · kq.ok true → 200 { ok: true }
  let kq;
  try {
    if (!(await gioiHanIpOtp(request.headers))) {
      return NextResponse.json({ loi: CAU_QUA_NHIEU_IP }, { status: 429 });
    }
    kq = await guiMa(sdt);
  } catch (lỗi) {
    console.error('Lỗi khi gửi mã OTP:', lỗi);
    return NextResponse.json({ loi: CAU_BAN }, { status: 503 });
  }
  if (!kq.ok) {
    return NextResponse.json({ loi: CAU_GUI_QUA_NHIEU }, { status: 429 });
  }

  return NextResponse.json({ ok: true });
}
