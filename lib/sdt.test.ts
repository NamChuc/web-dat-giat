// Ca thử SĐT quốc tế (issue #11, bài 3 PR C). C7–C8 ở mức API nằm trong app/api/don-hang/route.test.ts.
import { describe, expect, it } from 'vitest';
import { chuanHoaSdt } from './sdt';

describe('chuanHoaSdt', () => {
  it('S1: +84, khách gõ 0901234567 hoặc 901234567 → +84901234567', () => {
    expect(chuanHoaSdt('0901234567', '+84')).toBe('+84901234567');
    expect(chuanHoaSdt(' 901234567 ', '+84')).toBe('+84901234567');
  });

  it('S2: +86, số di động TQ 13812345678 → +8613812345678', () => {
    expect(chuanHoaSdt('13812345678', '+86')).toBe('+8613812345678');
  });

  it('S3: đã có dấu + thì đọc theo số, bỏ qua đầu số đang chọn', () => {
    expect(chuanHoaSdt('+8613812345678', '+84')).toBe('+8613812345678');
  });

  it('S4: sai → null (thiếu số, số bàn, chữ, trống, số VN mà chọn +86)', () => {
    expect(chuanHoaSdt('090123456', '+84')).toBeNull();
    expect(chuanHoaSdt('0281234567', '+84')).toBeNull();
    expect(chuanHoaSdt('abc', '+84')).toBeNull();
    expect(chuanHoaSdt('', '+84')).toBeNull();
    expect(chuanHoaSdt('0901234567', '+86')).toBeNull();
  });
});
