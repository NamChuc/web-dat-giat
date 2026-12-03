// Ca thử 7–11 (anh duyệt 03/12): dữ liệu BANG_GIA
import { describe, expect, it } from 'vitest';
import { BANG_GIA } from '@/lib/bang-gia';

const laSoNguyenDuong = (n: number) => Number.isInteger(n) && n > 0;

describe('BANG_GIA', () => {
  it('ca 7: đúng 4 gói, mã không trùng', () => {
    expect(BANG_GIA.goi).toHaveLength(4);
    const cacMa = BANG_GIA.goi.map((g) => g.ma);
    expect(new Set(cacMa).size).toBe(cacMa.length);
  });

  it('ca 8: mọi giá và phí > 0, là số nguyên', () => {
    const tatCa = [
      ...BANG_GIA.goi.map((g) => g.giaMotKg),
      ...BANG_GIA.phiGiao.map((m) => m.phi),
      BANG_GIA.giatRiengDoTrang,
    ];
    for (const so of tatCa) expect(laSoNguyenDuong(so), `giá ${so}`).toBe(true);
  });

  it('ca 9: gói sắp theo số giờ giảm dần (48 → 24 → 4 → 2)', () => {
    expect(BANG_GIA.goi.map((g) => g.soGio)).toEqual([48, 24, 4, 2]);
  });

  it('ca 10: mỗi khu vực chỉ thuộc 1 mức phí giao', () => {
    const tatCaKhuVuc = BANG_GIA.phiGiao.flatMap((m) => m.khuVuc);
    const biTrung = tatCaKhuVuc.filter((k, i) => tatCaKhuVuc.indexOf(k) !== i);
    expect(biTrung).toEqual([]);
  });

  it('ca 11: đơn tối thiểu 5 kg', () => {
    expect(BANG_GIA.donToiThieuKg).toBe(5);
  });
});
