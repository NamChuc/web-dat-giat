// Ca thử ô chọn ngày + giờ (anh duyệt 08/12): G1–G5. "Hiện tại" cố định để test không phụ thuộc ngày chạy.
import { describe, expect, it } from 'vitest';
import { cacGio, cacNgay, khoaNgay } from '@/lib/moc-gio';

const luc = (ngay: number, gio: number, phut = 0) => new Date(2026, 11, ngay, gio, phut);

describe('moc-gio', () => {
  it('G1: ngày mai có đủ 61 mốc, từ 07:00 đến 22:00', () => {
    const ds = cacGio('2026-12-09', luc(8, 9, 10));
    expect(ds).toHaveLength(61);
    expect(ds[0]).toBe('07:00');
    expect(ds.at(-1)).toBe('22:00');
  });
  it('G2: hôm nay lúc 9:10 → mốc đầu là 09:15', () => {
    expect(cacGio('2026-12-08', luc(8, 9, 10))[0]).toBe('09:15');
  });
  it('G2b: hôm nay đúng 9:15:00 → bỏ 09:15 (kiemGio đòi giờ nhận SAU hiện tại), mốc đầu 09:30', () => {
    expect(cacGio('2026-12-08', luc(8, 9, 15))[0]).toBe('09:30');
  });
  it('G3: hôm nay lúc 22:05 → hết mốc', () => {
    expect(cacGio('2026-12-08', luc(8, 22, 5))).toEqual([]);
  });
  it('G4: 15 ngày tới → 16 ngày, ngày cuối = hôm nay + 15', () => {
    const ds = cacNgay(luc(8, 9), 15);
    expect(ds).toHaveLength(16);
    expect(ds[0].khoa).toBe('2026-12-08');
    expect(ds.at(-1)?.khoa).toBe('2026-12-23');
    expect(ds[0].nhan).toBe('T3 08/12 (hôm nay)');
  });
  it('G4b: qua tháng/năm vẫn đúng (25/12 + 15 = 09/01/2027)', () => {
    expect(cacNgay(luc(25, 9), 15).at(-1)?.khoa).toBe('2027-01-09');
  });
  it('G5: mọi mốc có phút thuộc 00/15/30/45', () => {
    for (const g of cacGio('2026-12-09', luc(8, 9))) expect(['00', '15', '30', '45']).toContain(g.slice(3));
  });
  it('khoaNgay lấy giờ địa phương: 0:30 sáng 09/12 vẫn là 2026-12-09', () => {
    expect(khoaNgay(luc(9, 0, 30))).toBe('2026-12-09');
  });
});
