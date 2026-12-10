/**
 * lib/sdt.ts — SĐT quốc tế (issue #11): khách chọn đầu số (+84, +86) rồi nhập số; lưu dạng E.164 (+84901234567)
 * để sau nối WhatsApp/WeChat. Luật độ dài/đầu số từng nước lấy từ thư viện libphonenumber-js (bản "max" đủ luật).
 */
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';

/** Đầu số cho khách chọn. Thêm nước: thêm 1 dòng (mã nước theo ISO, vd 'KR' = Hàn Quốc) */
export const DAU_SO = [
  { ma: '+84', nuoc: 'VN' as CountryCode, ten: 'Việt Nam' },
  { ma: '+86', nuoc: 'CN' as CountryCode, ten: 'Trung Quốc' },
] as const;

export type MaDauSo = (typeof DAU_SO)[number]['ma'];

/**
 * Chuẩn hóa SĐT → dạng E.164, sai thì trả null.
 * - sdt bắt đầu bằng "+" → đọc như số quốc tế, bỏ qua dauSo (API nhận từ form)
 * - còn lại → đọc theo nước của dauSo (khách gõ "0901234567" hoặc "901234567" với +84)
 * Chỉ nhận số di động (WhatsApp/WeChat/SMS cần di động).
 */
export function chuanHoaSdt(sdt: string, dauSo: MaDauSo = '+84'): string | null {
  const s = sdt.trim();
  if (!s) return null;
  const nuoc = DAU_SO.find((d) => d.ma === dauSo)?.nuoc ?? 'VN';
  const so = s.startsWith('+') ? parsePhoneNumberFromString(s) : parsePhoneNumberFromString(s, nuoc);
  if (!so || !so.isValid()) return null;
  const loai = so.getType();
  if (loai !== 'MOBILE' && loai !== 'FIXED_LINE_OR_MOBILE') return null;
  return so.number;
}
