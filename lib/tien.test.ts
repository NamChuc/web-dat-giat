// Ca thử 1–6 (anh duyệt 03/12): hàm ghiTien
import { describe, expect, it } from 'vitest';
import { ghiTien } from '@/lib/tien';

describe('ghiTien', () => {
  it('ca 1: 30000 → "30.000₫"', () => expect(ghiTien(30000)).toBe('30.000₫'));
  it('ca 2: 0 → "0₫"', () => expect(ghiTien(0)).toBe('0₫'));
  it('ca 3: 1250000 → "1.250.000₫"', () => expect(ghiTien(1250000)).toBe('1.250.000₫'));
  it('ca 4: 999 → "999₫" (chưa đủ 4 chữ số thì không có dấu chấm)', () =>
    expect(ghiTien(999)).toBe('999₫'));
  it('ca 5: -1 → báo lỗi', () => expect(() => ghiTien(-1)).toThrow());
  it('ca 6: 1.5 → báo lỗi (tiền đồng không có số lẻ)', () => expect(() => ghiTien(1.5)).toThrow());
});
