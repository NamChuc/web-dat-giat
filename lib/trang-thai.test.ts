// Ca T1 (bài 4, PR C) + T4 (bài 5: thêm cho-xac-thuc): luật chuyển trạng thái. Viết TAY danh sách cặp đúng (không chép lại bảng BUOC_TIEP)
// để nếu ai sửa nhầm bảng thì test bắt được.
import { describe, expect, it } from 'vitest';
import { TRANG_THAI, TRANG_THAI_QUAN_TRI, buocTiep, duocChuyen, laTrangThai, type TrangThai } from './trang-thai';

const CAP_DUNG: [TrangThai, TrangThai][] = [
  ['cho-xac-thuc', 'moi'],
  ['cho-xac-thuc', 'huy'],
  ['moi', 'da-nhan'],
  ['moi', 'huy'],
  ['da-nhan', 'dang-giat'],
  ['da-nhan', 'huy'],
  ['dang-giat', 'dang-giao'],
  ['dang-giao', 'xong'],
];

describe('T1: luật chuyển trạng thái', () => {
  it('8 cặp đúng luật → true', () => {
    for (const [tu, den] of CAP_DUNG) expect(duocChuyen(tu, den), `${tu} → ${den}`).toBe(true);
  });

  it('41 cặp còn lại (đủ 7×7 trừ 8 cặp đúng) → false', () => {
    let dem = 0;
    for (const tu of TRANG_THAI) {
      for (const den of TRANG_THAI) {
        if (CAP_DUNG.some(([a, b]) => a === tu && b === den)) continue;
        expect(duocChuyen(tu, den), `${tu} → ${den}`).toBe(false);
        dem++;
      }
    }
    expect(dem).toBe(41);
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

  it('T4: không quay về cho-xac-thuc; quản trị không thấy trạng thái này', () => {
    for (const tu of TRANG_THAI) expect(duocChuyen(tu, 'cho-xac-thuc'), tu).toBe(false);
    expect(TRANG_THAI_QUAN_TRI).not.toContain('cho-xac-thuc');
    expect(TRANG_THAI_QUAN_TRI).toHaveLength(6);
  });

  it('laTrangThai chặn chuỗi rác', () => {
    expect(laTrangThai('moi')).toBe(true);
    expect(laTrangThai('MOI')).toBe(false);
    expect(laTrangThai('')).toBe(false);
    expect(laTrangThai(undefined)).toBe(false);
    expect(laTrangThai("moi'; DROP TABLE don_hang;--")).toBe(false);
  });
});
