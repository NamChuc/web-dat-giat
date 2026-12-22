/**
 * lib/otp.ts — MÃ XÁC NHẬN 6 SỐ gửi qua SMS cho khách (bài 5, PR A). Tầng 2: em viết, anh đọc để kiểm.
 *
 * Khóa Redis (sdt luôn ở dạng E.164, vd +84901111111 — gọi chuanHoaSdt trước khi vào đây):
 *   otp:<sdt>      → chuỗi BĂM của mã (không lưu mã thô, ca O12), hạn 5 phút
 *   otp-sai:<sdt>  → số lần nhập sai mã hiện tại; đủ 5 → hủy mã (ca O4, ②A: không khóa SĐT)
 *   otp-gui:<sdt>  → số lần gửi mã trong 15 phút; quá 3 → từ chối (ca O6, lớp app của Q3A)
 *
 * Vì sao băm CÓ KHÓA (HMAC + OTP_BI_MAT trong .env) chứ không băm thường (sha256(mã)):
 *   mã chỉ có 1.000.000 khả năng → ai đọc được Redis thử hết 1 triệu mã băm thường trong chưa tới 1 giây.
 *   Băm có khóa: không có OTP_BI_MAT thì không thử được. Ghép thêm sdt để 2 khách cùng mã ra 2 chuỗi khác nhau.
 * Ca thử: lib/otp.test.ts (T3, O2–O6, O12).
 */
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { layRedis } from '@/lib/redis';
import { ghiSmsGia } from '@/lib/sms-gia';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export const HAN_OTP_GIAY = 5 * 60;
export const SO_LAN_SAI_TOI_DA = 5;
export const SO_LAN_GUI_TOI_DA = 3;
export const CUA_SO_GUI_GIAY = 15 * 60;

export const khoaOtp = (sdt: string) => `otp:${sdt}`;
export const khoaOtpSai = (sdt: string) => `otp-sai:${sdt}`;
export const khoaOtpGui = (sdt: string) => `otp-gui:${sdt}`;

/** Mã 6 số ngẫu nhiên an toàn (randomInt của crypto, không dùng Math.random). Có thể bắt đầu bằng 0 → "004213". */
export function taoMa(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

/** HMAC-SHA256(OTP_BI_MAT, "<sdt>:<mã>") → 64 ký tự hex */
export function bamMa(sdt: string, ma: string): string {
  let biMat = process.env.OTP_BI_MAT;
  if (!biMat) {
    try {
      biMat = (getCloudflareContext().env as { OTP_BI_MAT?: string }).OTP_BI_MAT;
    } catch {
      // ngoài Workers
    }
  }
  if (!biMat) throw new Error('Thiếu OTP_BI_MAT — chép dòng OTP_BI_MAT trong .env.example sang .env');
  return createHmac('sha256', biMat).update(`${sdt}:${ma}`).digest('hex');
}

export type KetQuaGui = { ok: true } | { ok: false; ly: 'qua-nhieu' };

/**
 * Gửi mã mới cho sdt: kiểm giới hạn gửi → tạo mã → lưu bản băm → xóa đếm sai cũ → gửi SMS (giả).
 * KHÔNG trả mã ra ngoài: API chỉ được nói "đã gửi", mã chỉ đi theo SMS.
 * Redis lỗi → ném LoiRedis (API bắt, trả 503).
 */
export async function guiMa(sdt: string): Promise<KetQuaGui> {
  const r = await layRedis();
  const soLanGui = await r.incr(khoaOtpGui(sdt));
  if (soLanGui === 1) await r.expire(khoaOtpGui(sdt), CUA_SO_GUI_GIAY); // hẹn giờ ở lần đầu, giống dem-sai bài 4
  if (soLanGui > SO_LAN_GUI_TOI_DA) return { ok: false, ly: 'qua-nhieu' };

  const ma = taoMa();
  await r.set(khoaOtp(sdt), bamMa(sdt, ma), { EX: HAN_OTP_GIAY }); // mã mới đè mã cũ
  await r.del(khoaOtpSai(sdt));
  await ghiSmsGia(sdt, `giatmoi: ma xac nhan cua ban la ${ma}, het han sau 5 phut. Khong dua ma nay cho ai.`);
  return { ok: true };
}

export type KetQuaKiem =
  | { ok: true }
  | { ok: false; ly: 'sai'; conLai: number }
  | { ok: false; ly: 'da-huy' } // sai đủ 5 lần
  | { ok: false; ly: 'het-han' }; // quá 5 phút / chưa từng gửi / đã dùng rồi

/**
 * Khách nhập mã. Đúng → xóa mã (mỗi mã dùng 1 lần, ca O2). Sai → đếm; đủ 5 lần → xóa mã (ca O4).
 * So bằng timingSafeEqual (như lib/mat-khau.ts) để thời gian trả lời không lộ "đúng được mấy ký tự đầu".
 */
export async function kiemMa(sdt: string, ma: string): Promise<KetQuaKiem> {
  const r = await layRedis();
  const bamLuu = await r.get(khoaOtp(sdt));
  if (!bamLuu) {
    const soSai = Number(await r.get(khoaOtpSai(sdt)));
    return soSai >= SO_LAN_SAI_TOI_DA ? { ok: false, ly: 'da-huy' } : { ok: false, ly: 'het-han' };
  }

  const dung = /^\d{6}$/.test(ma) && timingSafeEqual(Buffer.from(bamMa(sdt, ma), 'hex'), Buffer.from(bamLuu, 'hex'));
  if (dung) {
    await r.del([khoaOtp(sdt), khoaOtpSai(sdt)]);
    return { ok: true };
  }

  const soSai = await r.incr(khoaOtpSai(sdt));
  if (soSai === 1) await r.expire(khoaOtpSai(sdt), HAN_OTP_GIAY);
  if (soSai >= SO_LAN_SAI_TOI_DA) {
    await r.del(khoaOtp(sdt)); // hủy mã; giữ otp-sai để lần sau báo "đã hủy" thay vì "hết hạn"
    return { ok: false, ly: 'da-huy' };
  }
  return { ok: false, ly: 'sai', conLai: SO_LAN_SAI_TOI_DA - soSai };
}

/** Câu báo cho khách theo kết quả kiemMa (API PR B dùng chung để câu chữ thống nhất) */
export function cauBaoKiem(kq: Exclude<KetQuaKiem, { ok: true }>): string {
  if (kq.ly === 'sai') return `Mã không đúng, còn ${kq.conLai} lần`;
  if (kq.ly === 'da-huy') return 'Mã đã hủy do nhập sai nhiều lần, bấm Gửi lại mã';
  return 'Mã đã hết hạn, bấm Gửi lại mã';
}

export const CAU_GUI_QUA_NHIEU = 'Gửi quá nhiều mã, thử lại sau 15 phút';
