// Ca T3, O2–O6, O12 (bài 5, PR A): lib/otp.ts. Cần Redis đang chạy.
// Mỗi ca dùng 1 SĐT riêng ngẫu nhiên → các ca không giẫm khóa Redis của nhau.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dongRedis, layRedis } from '@/lib/redis';
import { docSmsGia } from '@/lib/sms-gia';
import {
  bamMa,
  guiMa,
  HAN_OTP_GIAY,
  khoaOtp,
  kiemMa,
  SO_LAN_SAI_TOI_DA,
  taoMa,
} from './otp';

beforeAll(() => {
  process.env.OTP_BI_MAT ??= 'bi-mat-chi-de-test';
});
afterAll(dongRedis);

const sdtMoi = () => `+8490${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;

/** Lấy mã vừa gửi cho sdt từ SMS giả (giống khách đọc tin nhắn) */
async function maVuaGui(sdt: string): Promise<string> {
  const tin = (await docSmsGia()).find((t) => t.sdt === sdt);
  const ma = tin?.noiDung.match(/\b\d{6}\b/)?.[0];
  if (!ma) throw new Error(`Không thấy SMS cho ${sdt}`);
  return ma;
}

/** Một mã 6 số chắc chắn khác mã đúng */
const maSai = (dung: string) => (dung === '000000' ? '111111' : '000000');

describe('T3: sinh mã', () => {
  it('10.000 lần: luôn 6 chữ số, có mã bắt đầu bằng 0', () => {
    let coSo0Dau = false;
    for (let i = 0; i < 10_000; i++) {
      const ma = taoMa();
      expect(ma).toMatch(/^\d{6}$/);
      if (ma.startsWith('0')) coSo0Dau = true;
    }
    expect(coSo0Dau).toBe(true);
  });

  it('bamMa: cùng mã khác SĐT → khác chuỗi băm; 64 ký tự hex', () => {
    expect(bamMa('+84901111111', '123456')).toMatch(/^[0-9a-f]{64}$/);
    expect(bamMa('+84901111111', '123456')).not.toBe(bamMa('+84902222222', '123456'));
  });
});

describe('lib/otp', () => {
  it('O2: nhập đúng → ok; mã chỉ dùng 1 lần (nhập lại → hết hạn); khóa otp bị xóa', async () => {
    const sdt = sdtMoi();
    expect(await guiMa(sdt)).toEqual({ ok: true });
    const ma = await maVuaGui(sdt);
    expect(await kiemMa(sdt, ma)).toEqual({ ok: true });
    expect(await (await layRedis()).exists(khoaOtp(sdt))).toBe(0);
    expect(await kiemMa(sdt, ma)).toEqual({ ok: false, ly: 'het-han' });
  });

  it('O3: nhập sai → còn 4 lần; mã đúng vẫn dùng được sau đó', async () => {
    const sdt = sdtMoi();
    await guiMa(sdt);
    const ma = await maVuaGui(sdt);
    expect(await kiemMa(sdt, maSai(ma))).toEqual({ ok: false, ly: 'sai', conLai: 4 });
    expect(await kiemMa(sdt, 'abc')).toEqual({ ok: false, ly: 'sai', conLai: 3 }); // không phải 6 số cũng tính sai
    expect(await kiemMa(sdt, ma)).toEqual({ ok: true });
  });

  it('O4: sai 5 lần → hủy; lần 6 nhập ĐÚNG vẫn bị từ chối; gửi mã mới thì dùng được', async () => {
    const sdt = sdtMoi();
    await guiMa(sdt);
    const ma = await maVuaGui(sdt);
    for (let i = 1; i < SO_LAN_SAI_TOI_DA; i++) expect((await kiemMa(sdt, maSai(ma))).ok).toBe(false);
    expect(await kiemMa(sdt, maSai(ma))).toEqual({ ok: false, ly: 'da-huy' });
    expect(await kiemMa(sdt, ma)).toEqual({ ok: false, ly: 'da-huy' });

    await guiMa(sdt);
    expect(await kiemMa(sdt, await maVuaGui(sdt))).toEqual({ ok: true });
  });

  it('O5: mã hết hạn (xóa khóa giả hết 5 phút) → het-han', async () => {
    const sdt = sdtMoi();
    await guiMa(sdt);
    const ma = await maVuaGui(sdt);
    await (await layRedis()).del(khoaOtp(sdt));
    expect(await kiemMa(sdt, ma)).toEqual({ ok: false, ly: 'het-han' });
  });

  it('O6: lần gửi thứ 4 trong 15 phút → qua-nhieu, không có SMS mới', async () => {
    const sdt = sdtMoi();
    for (let i = 0; i < 3; i++) expect(await guiMa(sdt)).toEqual({ ok: true });
    const soTinTruoc = (await docSmsGia()).filter((t) => t.sdt === sdt).length;
    expect(await guiMa(sdt)).toEqual({ ok: false, ly: 'qua-nhieu' });
    expect((await docSmsGia()).filter((t) => t.sdt === sdt).length).toBe(soTinTruoc);
  });

  it('O12: Redis giữ chuỗi băm, không có mã thô; hạn ≤ 5 phút', async () => {
    const sdt = sdtMoi();
    await guiMa(sdt);
    const ma = await maVuaGui(sdt);
    const r = await layRedis();
    const luu = await r.get(khoaOtp(sdt));
    expect(luu).toMatch(/^[0-9a-f]{64}$/);
    expect(luu).not.toContain(ma);
    const ttl = await r.ttl(khoaOtp(sdt));
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(HAN_OTP_GIAY);
  });
});
