// Ca T2a–T2d: băm / kiểm mật khẩu (lib/mat-khau.ts). Em (Claude) viết sẵn; anh viết mat-khau.ts cho tới khi xanh hết.
import { describe, expect, it } from 'vitest';
import { bamMatKhau, kiemMatKhau } from '@/lib/mat-khau';

describe('mật khẩu', () => {
  it('T2a: băm ra đúng định dạng scrypt$<32 hex>$<128 hex>, không chứa mật khẩu thô', async () => {
    const bam = await bamMatKhau('matkhau-thu-1');
    expect(bam).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(bam).not.toContain('matkhau-thu-1');
  });

  it('T2b: đúng mật khẩu → true, sai 1 ký tự → false', async () => {
    const bam = await bamMatKhau('matkhau-thu-1');
    expect(await kiemMatKhau('matkhau-thu-1', bam)).toBe(true);
    expect(await kiemMatKhau('matkhau-thu-2', bam)).toBe(false);
  });

  it('T2c: cùng mật khẩu băm 2 lần → 2 chuỗi khác nhau (có muối), cả 2 đều kiểm đúng', async () => {
    const a = await bamMatKhau('trung-nhau');
    const b = await bamMatKhau('trung-nhau');
    expect(a).not.toBe(b);
    expect(await kiemMatKhau('trung-nhau', a)).toBe(true);
    expect(await kiemMatKhau('trung-nhau', b)).toBe(true);
  });

  it('T2d: chuỗi băm hỏng → false, không ném lỗi', async () => {
    expect(await kiemMatKhau('x', '')).toBe(false);
    expect(await kiemMatKhau('x', 'md5$abc$def')).toBe(false);
    expect(await kiemMatKhau('x', 'scrypt$00$11')).toBe(false); // băm ngắn hơn 64 byte
    expect(await kiemMatKhau('x', 'scrypt$chi-co-2-phan')).toBe(false);
  });
});
