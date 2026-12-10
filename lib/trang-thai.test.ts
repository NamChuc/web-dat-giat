// Ca T1 (bài 4, PR C): luật chuyển trạng thái. Viết TAY danh sách cặp đúng (không chép lại bảng BUOC_TIEP)
// để nếu ai sửa nhầm bảng thì test bắt được.
import { describe, expect, it } from 'vitest';
import { TRANG_THAI, buocTiep, duocChuyen, laTrangThai, type TrangThai } from './trang-thai';

const CAP_DUNG: [TrangThai, TrangThai][] = [
  ['moi', 'da-nhan'],
  ['moi', 'huy'],
  ['da-nhan', 'dang-giat'],
  ['da-nhan', 'huy'],
  ['dang-giat', 'dang-giao'],
  ['dang-giao', 'xong'],
];

describe('T1: luật chuyển trạng thái', () => {
  it('6 cặp đúng luật → true', () => {
    for (const [tu, den] of CAP_DUNG) expect(duocChuyen(tu, den), `${tu} → ${den}`).toBe(true);
  });

  it('30 cặp còn lại (đủ 6×6 trừ 6 cặp đúng) → false', () => {
    let dem = 0;
    for (const tu of TRANG_THAI) {
      for (const den of TRANG_THAI) {
        if (CAP_DUNG.some(([a, b]) => a === tu && b === den)) continue;
        expect(duocChuyen(tu, den), `${tu} → ${den}`).toBe(false);
        dem++;
      }
    }
    expect(dem).toBe(30);
  });

  it('Q9: xong → moi bị chặn; xong và huy là trạng thái cuối', () => {
    expect(duocChuyen('xong', 'moi')).toBe(false);
    expect(buocTiep('xong')).toEqual([]);
    expect(buocTiep('huy')).toEqual([]);
  });

  it('Đã vào máy giặt thì không hủy được nữa', () => {
    expect(duocChuyen('dang-giat', 'huy')).toBe(false);
    expect(duocChuyen('dang-giao', 'huy')).toBe(false);
  });

  it('laTrangThai chặn chuỗi rác', () => {
    expect(laTrangThai('moi')).toBe(true);
    expect(laTrangThai('MOI')).toBe(false);
    expect(laTrangThai('')).toBe(false);
    expect(laTrangThai(undefined)).toBe(false);
    expect(laTrangThai("moi'; DROP TABLE don_hang;--")).toBe(false);
  });
});
