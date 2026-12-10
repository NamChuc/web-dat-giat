/**
 * lib/tam-tinh.ts — LOGIC NGHIỆP VỤ của form đặt hàng (bài 2): tính tạm tiền, kiểm giờ, kiểm SĐT.
 *
 * Mọi con số (giá, phụ phí, phí giao, tối thiểu, quận) lấy từ lib/bang-gia.ts — file này KHÔNG gõ số giá.
 * Dữ liệu sai → ném Error với câu tiếng Việt; form bắt lỗi và hiện nguyên câu đó cho khách.
 */
import { BANG_GIA, type GoiGiat, type MucPhiGiao } from '@/lib/bang-gia';

/** Khách chọn gì ở bước 1–2 */
export type LuaChon = {
  maGoi: string; // 'tieu-chuan' | 'hoa-toc' | …
  kgUoc: number; // số kg khách tự ước, số nguyên ≥ 1
  doTrang: boolean; // có giặt riêng đồ trắng không
  khuVuc: string; // tên quận cũ, ví dụ 'Quận 1'
};

/** Tạm tính, tách từng phần để form hiện chi tiết */
export type TamTinh = {
  kgTinh: number; // số kg dùng để tính tiền (đã nâng lên mức tối thiểu)
  tienGiat: number;
  phuPhi: number; // giặt riêng đồ trắng
  phiGiao: number;
  tong: number;
};

const GOI_CHI_KHU_GAN = 'uu-tien'; // gói 2 giờ: chỉ nhận khu Gần (đi xa không kịp)
const TEN_MUC_GAN = 'Gần';
export const GIO_MO_CUA = 7 * 60; // 7:00, tính bằng phút trong ngày
export const GIO_DONG_CUA = 22 * 60; // 22:00 (vẫn nhận/giao đúng 22:00)
export const BUOC_PHUT = 15;
export const SO_NGAY_DAT_TRUOC = 15;

export function timGoi(maGoi: string): GoiGiat {
  const goi = BANG_GIA.goi.find((g) => g.ma === maGoi);
  if (!goi) throw new Error(`Không có gói "${maGoi}"`);
  return goi;
}

export function timMucPhi(khuVuc: string): MucPhiGiao {
  const muc = BANG_GIA.phiGiao.find((m) => m.khuVuc.includes(khuVuc));
  if (!muc) throw new Error(`Chưa phục vụ khu vực "${khuVuc}"`);
  return muc;
}

export function tamTinh(chon: LuaChon): TamTinh {
  // Guard clause: chặn dữ liệu sai trước khi tính
  if (!Number.isInteger(chon.kgUoc) || chon.kgUoc < 1) {
    throw new Error('Số kg phải là số nguyên từ 1 trở lên');
  }
  const goi = timGoi(chon.maGoi);
  const muc = timMucPhi(chon.khuVuc);
  if (goi.ma === GOI_CHI_KHU_GAN && muc.ten !== TEN_MUC_GAN) {
    throw new Error(`Gói ${goi.ten} (${goi.soGio} giờ) chỉ nhận khu ${TEN_MUC_GAN}`);
  }

  // Dưới mức tối thiểu thì tính theo mức tối thiểu
  const kgTinh = Math.max(chon.kgUoc, BANG_GIA.donToiThieuKg);
  const tienGiat = goi.giaMotKg * kgTinh;
  const phuPhi = chon.doTrang ? BANG_GIA.giatRiengDoTrang : 0;
  const phiGiao = muc.phi; // 1 lần mỗi đơn (gồm cả lấy và giao)
  return { kgTinh, tienGiat, phuPhi, phiGiao, tong: tienGiat + phuPhi + phiGiao };
}

/** Một mốc giờ có nằm trong giờ mở cửa và tròn 15 phút không */
function kiemMocGio(moc: Date, ten: string): void {
  const gio = (moc.getUTCHours() + 7) % 24 ; // UTC+7
  const phut = gio * 60 + moc.getUTCMinutes();
  if (phut < GIO_MO_CUA || phut > GIO_DONG_CUA) {
    throw new Error(`Giờ ${ten} phải từ 7:00 đến 22:00`);
  }
  if (moc.getUTCMinutes() % BUOC_PHUT !== 0 || moc.getUTCSeconds() !== 0) {
    throw new Error(`Giờ ${ten} phải tròn ${BUOC_PHUT} phút (ví dụ 9:00, 9:15)`);
  }
}

/**
 * Kiểm giờ nhận và giờ giao. "bayGio" truyền vào (không tự gọi new Date()) để test cố định được thời điểm.
 */
export function kiemGio(nhan: Date, giao: Date, maGoi: string, bayGio: Date): void {
  if (Number.isNaN(nhan.getTime()) || Number.isNaN(giao.getTime())) {
    throw new Error('Chưa chọn đủ giờ nhận và giờ giao');
  }
  kiemMocGio(nhan, 'nhận');
  kiemMocGio(giao, 'giao');

  const MOT_GIO = 60 * 60 * 1000;
  if (nhan.getTime() <= bayGio.getTime()) throw new Error('Giờ nhận phải sau thời điểm hiện tại');
  if (nhan.getTime() > bayGio.getTime() + SO_NGAY_DAT_TRUOC * 24 * MOT_GIO) {
    throw new Error(`Ngày nhận đồ chỉ chọn được trong ${SO_NGAY_DAT_TRUOC} ngày tới`);
  }

  const goi = timGoi(maGoi);
  if (giao.getTime() < nhan.getTime() + goi.soGio * MOT_GIO) {
    throw new Error(`Gói ${goi.ten} cần ${goi.soGio} giờ: giờ giao phải cách giờ nhận ít nhất ${goi.soGio} giờ`);
  }
}

/** SĐT di động Việt Nam: đúng 10 chữ số, bắt đầu bằng 0 */
export function kiemSdt(sdt: string): boolean {
  return /^0\d{9}$/.test(sdt.trim());
}
