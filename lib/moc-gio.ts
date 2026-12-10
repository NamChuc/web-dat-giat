/**
 * lib/moc-gio.ts — DANH SÁCH NGÀY và MỐC GIỜ cho ô chọn ở bước 3 form đặt hàng.
 * Khách CHỌN từ danh sách (không gõ tay) → giờ luôn tròn 15 phút, trong 7:00–22:00.
 * Luật (giờ mở cửa, bước 15 phút, đặt trước 15 ngày) lấy từ lib/tam-tinh.ts, không ghi lại số ở đây.
 * "bayGio" truyền vào (không tự gọi new Date()) để test cố định được thời điểm.
 */
import { BUOC_PHUT, GIO_DONG_CUA, GIO_MO_CUA } from '@/lib/tam-tinh';

export type NgayChon = { khoa: string; nhan: string }; // khoa "2026-12-08" · nhan "T3 08/12 (hôm nay)"

const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const hai = (n: number) => String(n).padStart(2, '0');

/** Khóa ngày theo GIỜ ĐỊA PHƯƠNG ("2026-12-08"). Không dùng toISOString(): đó là giờ UTC, 0:00–6:59 ở VN sẽ lùi 1 ngày. */
export function khoaNgay(d: Date): string {
  return `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}`;
}

/** Hôm nay + soNgay ngày tới (soNgay = 15 → 16 ngày) */
export function cacNgay(bayGio: Date, soNgay: number): NgayChon[] {
  const ds: NgayChon[] = [];
  for (let i = 0; i <= soNgay; i++) {
    const d = new Date(bayGio.getFullYear(), bayGio.getMonth(), bayGio.getDate() + i);
    const nhan = `${THU[d.getDay()]} ${hai(d.getDate())}/${hai(d.getMonth() + 1)}`;
    ds.push({ khoa: khoaNgay(d), nhan: i === 0 ? `${nhan} (hôm nay)` : i === 1 ? `${nhan} (ngày mai)` : nhan });
  }
  return ds;
}

/** Các mốc "07:00" … "22:00" cách 15 phút; nếu ngày là HÔM NAY thì bỏ mốc đã qua (bằng giờ hiện tại cũng bỏ) */
export function cacGio(ngay: string, bayGio: Date): string[] {
  const homNay = ngay === khoaNgay(bayGio);
  const phutBayGio = bayGio.getHours() * 60 + bayGio.getMinutes() + (bayGio.getSeconds() > 0 ? 1 : 0);
  const ds: string[] = [];
  for (let p = GIO_MO_CUA; p <= GIO_DONG_CUA; p += BUOC_PHUT) {
    if (homNay && p <= phutBayGio) continue;
    ds.push(`${hai(Math.floor(p / 60))}:${hai(p % 60)}`);
  }
  return ds;
}
