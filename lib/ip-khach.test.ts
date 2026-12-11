import { describe, expect, it } from 'vitest';
import { ipKhach } from './ip-khach';

describe('ipKhach', () => {
  it('qua nginx: lấy IP khách nginx ghi vào header', () => {
    const h = new Headers({ 'x-forwarded-for': '172.18.0.1', 'x-real-ip': '172.18.0.1' });
    expect(ipKhach(h)).toBe('172.18.0.1');
  });

  it('khách tự gửi X-Forwarded-For giả → vẫn lấy IP thật nginx ghi', () => {
    const h = new Headers({ 'x-forwarded-for': '1.2.3.4, 172.18.0.1', 'x-real-ip': '172.18.0.1' });
    expect(ipKhach(h)).toBe('172.18.0.1');
  });

  it('không có X-Real-IP → lấy phần CUỐI X-Forwarded-For (trạm gần nhất ghi)', () => {
    expect(ipKhach(new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.9' }))).toBe('10.0.0.9');
  });

  it('chỉ có X-Real-IP', () => {
    expect(ipKhach(new Headers({ 'x-real-ip': ' 10.0.0.5 ' }))).toBe('10.0.0.5');
  });

  it('không qua nginx (không header) → null', () => {
    expect(ipKhach(new Headers())).toBeNull();
  });
});
