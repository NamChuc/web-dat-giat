// Ca thử bài 2 (anh duyệt 03/12): tạm tính, giờ nhận/giao, SĐT. Số mong đợi tính tay từ giá thử trong lib/bang-gia.ts.
import { describe, expect, it } from 'vitest';
import { BANG_GIA } from '@/lib/bang-gia';
import { kiemGio, kiemSdt, tamTinh } from '@/lib/tam-tinh';

const don = (maGoi: string, kgUoc: number, khuVuc: string, doTrang = false) => ({ maGoi, kgUoc, khuVuc, doTrang });
// Mốc giờ VIỆT NAM (UTC+7) cố định, không phụ thuộc múi giờ máy chạy test (npm test chạy TZ=UTC như máy chủ)
const luc = (ngay: number, gio: number, phut = 0) => new Date(Date.UTC(2026, 11, ngay, gio - 7, phut));
const BAY_GIO = luc(3, 10); // cố định "hiện tại" = 03/12/2026 10:00

describe('tamTinh', () => {
  it('B1: Tiêu chuẩn 5 kg Quận 1 → 140.000', () => {
    expect(tamTinh(don('tieu-chuan', 5, 'Quận 1')).tong).toBe(140_000);
  });
  it('B2: Tiêu chuẩn 3 kg (dưới tối thiểu) Quận 1 → tính 5 kg → 140.000', () => {
    expect(tamTinh(don('tieu-chuan', 3, 'Quận 1')).tong).toBe(140_000);
  });
  it('B3: Hỏa tốc 8 kg Quận 7 + đồ trắng → 465.000', () => {
    expect(tamTinh(don('hoa-toc', 8, 'Quận 7', true)).tong).toBe(465_000);
  });
  it('B4: Giặt chăn 6 kg Gò Vấp → 275.000', () => {
    expect(tamTinh(don('giat-chan', 6, 'Gò Vấp')).tong).toBe(275_000);
  });
  it('B5: Ưu tiên 5 kg Quận 1 → 615.000', () => {
    expect(tamTinh(don('uu-tien', 5, 'Quận 1')).tong).toBe(615_000);
  });
  it('B6: Ưu tiên ở Quận 7 (khu Xa) → lỗi', () => {
    expect(() => tamTinh(don('uu-tien', 5, 'Quận 7'))).toThrow(/chỉ nhận khu Gần/);
  });
  it('B7: Quận 2 (ngoài 22 quận đã khai) → lỗi', () => {
    expect(() => tamTinh(don('tieu-chuan', 5, 'Quận 2'))).toThrow(/Chưa phục vụ/);
  });
  it('B8: kg = 0, -1, 2.5 → lỗi', () => {
    for (const kg of [0, -1, 2.5]) expect(() => tamTinh(don('tieu-chuan', kg, 'Quận 1')), `kg ${kg}`).toThrow();
  });
  it('B9: mã gói "abc" → lỗi', () => {
    expect(() => tamTinh(don('abc', 5, 'Quận 1'))).toThrow(/Không có gói/);
  });
  it('B10: ca B3 xem từng phần', () => {
    expect(tamTinh(don('hoa-toc', 8, 'Quận 7', true))).toEqual({
      kgTinh: 8, tienGiat: 360_000, phuPhi: 70_000, phiGiao: 35_000, tong: 465_000,
    });
  });
});

describe('kiemGio', () => {
  it('B11: Tiêu chuẩn nhận 05/12 9:00 — giao 06/12 8:45 lỗi, 06/12 9:00 hợp lệ', () => {
    expect(() => kiemGio(luc(5, 9), luc(6, 8, 45), 'tieu-chuan', BAY_GIO)).toThrow(/24 giờ/);
    expect(() => kiemGio(luc(5, 9), luc(6, 9), 'tieu-chuan', BAY_GIO)).not.toThrow();
  });
  it('B12: nhận 6:45, 22:15, 9:10 → lỗi', () => {
    for (const [gio, phut] of [[6, 45], [22, 15], [9, 10]]) {
      expect(() => kiemGio(luc(5, gio, phut), luc(7, 9), 'tieu-chuan', BAY_GIO), `${gio}:${phut}`).toThrow();
    }
  });
  it('B15: Giặt chăn (48 giờ) nhận 05/12 9:00 — giao 07/12 8:45 lỗi, 07/12 9:00 hợp lệ', () => {
    expect(() => kiemGio(luc(5, 9), luc(7, 8, 45), 'giat-chan', BAY_GIO)).toThrow(/48 giờ/);
    expect(() => kiemGio(luc(5, 9), luc(7, 9), 'giat-chan', BAY_GIO)).not.toThrow();
  });
  it('B16: hiện tại 03/12 10:00 — nhận 18/12 9:00 hợp lệ, nhận 18/12 10:15 lỗi (quá 15 ngày)', () => {
    expect(() => kiemGio(luc(18, 9), luc(19, 9), 'tieu-chuan', BAY_GIO)).not.toThrow();
    expect(() => kiemGio(luc(18, 10, 15), luc(19, 11), 'tieu-chuan', BAY_GIO)).toThrow(/Ngày nhận đồ/);
  });
});

describe('kiemGio theo giờ Việt Nam (lỗi 08/12: máy chủ UTC chặn giờ sáng)', () => {
  it('B17: máy chủ UTC — nhận 9:00 sáng VN (02:00Z) hợp lệ; 6:45 VN (23:45Z hôm trước) lỗi; 22:00 VN (15:00Z) hợp lệ', () => {
    const bayGio = new Date('2026-12-08T03:00:00Z'); // 08/12 10:00 VN
    expect(() => kiemGio(new Date('2026-12-09T02:00:00Z'), new Date('2026-12-10T02:00:00Z'), 'tieu-chuan', bayGio)).not.toThrow();
    expect(() => kiemGio(new Date('2026-12-08T23:45:00Z'), new Date('2026-12-10T02:00:00Z'), 'tieu-chuan', bayGio)).toThrow(/7:00 đến 22:00/);
    expect(() => kiemGio(new Date('2026-12-09T15:00:00Z'), new Date('2026-12-10T15:00:00Z'), 'tieu-chuan', bayGio)).not.toThrow();
  });
});

describe('khu vực và SĐT', () => {
  it('B13: đủ 22 quận/huyện cũ TP.HCM, mỗi nơi có phí giao', () => {
    // Danh sách gõ độc lập với lib/bang-gia.ts: thiếu quận nào bên đó là ca này đỏ
    const QUAN_CU = [
      'Quận 1', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7', 'Quận 8', 'Quận 10', 'Quận 11', 'Quận 12',
      'Bình Chánh', 'Bình Tân', 'Bình Thạnh', 'Cần Giờ', 'Củ Chi', 'Gò Vấp',
      'Hóc Môn', 'Nhà Bè', 'Phú Nhuận', 'Tân Bình', 'Tân Phú', 'Thủ Đức',
    ];
    expect(QUAN_CU).toHaveLength(22);
    const daKhai = BANG_GIA.phiGiao.flatMap((m) => m.khuVuc);
    expect(QUAN_CU.filter((q) => !daKhai.includes(q))).toEqual([]);
  });
  it('B14: SĐT 0901234567 hợp lệ; 090123456, 1901234567 lỗi', () => {
    expect(kiemSdt('0901234567')).toBe(true);
    expect(kiemSdt('090123456')).toBe(false);
    expect(kiemSdt('1901234567')).toBe(false);
  });
});
