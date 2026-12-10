/**
 * lib/mat-khau.ts — băm và kiểm mật khẩu nhân viên (bài 4, PR B). ANH VIẾT phần TODO b2 (tầng 1).
 *
 * Vì sao phải BĂM: DB bị lộ thì kẻ xấu chỉ thấy chuỗi băm, không đọc ngược ra mật khẩu được.
 * scrypt = hàm băm CHẬM có chủ đích (đoán thử hàng tỷ mật khẩu sẽ rất tốn thời gian), có sẵn trong Node.
 * "salt" (muối) = 16 byte ngẫu nhiên trộn vào trước khi băm → 2 người cùng mật khẩu vẫn ra 2 chuỗi khác nhau.
 *
 * Định dạng chuỗi lưu DB (cột mat_khau_bam):  scrypt$<muối dạng hex>$<kết quả băm dạng hex>
 *   vd: scrypt$9f2c...(32 ký tự)$a71b...(128 ký tự)
 *
 * Ca thử: lib/mat-khau.test.ts (T2a–T2d) — chạy: npx vitest run lib/mat-khau.test.ts
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
 * import { promisify } from 'node:util';
 * const scryptAsync = promisify(scrypt) as (matKhau: string, muoi: Buffer, doDai: number) => Promise<Buffer>;
 */

import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (matKhau: string, muoi: Buffer, doDai: number) => Promise<Buffer>;

/** Độ dài kết quả băm (byte). 64 byte = 128 ký tự hex. */
export const DO_DAI_BAM = 64;

/** Băm mật khẩu → chuỗi lưu DB. */
export async function bamMatKhau(matKhau: string): Promise<string> {
  // TODO b2a: muối = randomBytes(16)
  const muoi = randomBytes(16);
  // TODO b2b: ketQua = await scryptAsync(matKhau, muoi, DO_DAI_BAM)
  const ketQua = await scryptAsync(matKhau, muoi, DO_DAI_BAM);
  // TODO b2c: trả về `scrypt$${muối.toString('hex')}$${ketQua.toString('hex')}`
  return `scrypt$${muoi.toString('hex')}$${ketQua.toString('hex')}`;
}

/** Kiểm mật khẩu khách nhập có khớp chuỗi băm trong DB không. Chuỗi hỏng/sai định dạng → false (không ném lỗi). */
export async function kiemMatKhau(matKhau: string, chuoiBam: string): Promise<boolean> {
  // TODO b2d: tách chuoiBam theo dấu '$' → 3 phần [ten, muoiHex, bamHex]; ten khác 'scrypt' hoặc thiếu phần → false
  const phan = chuoiBam.split('$');
  if (phan.length !== 3 || phan[0] !== 'scrypt') {
    return false;
  }
  const muoiHex = phan[1];
  const bamHex = phan[2];
  
  // TODO b2e: băm lại matKhau bằng CHÍNH muối đó: Buffer.from(muoiHex, 'hex') → scryptAsync(...)
  const muoi = Buffer.from(muoiHex, 'hex');
  const ketQua = await scryptAsync(matKhau, muoi, DO_DAI_BAM);
  // TODO b2f: so 2 kết quả bằng timingSafeEqual(a, b) — KHÔNG dùng ===
  //           (=== dừng ở byte sai đầu tiên → đo thời gian trả lời đoán dần được; timingSafeEqual luôn so hết)
  //           Lưu ý: timingSafeEqual NÉM LỖI nếu 2 Buffer khác độ dài → kiểm độ dài trước.
  const bamCu = Buffer.from(bamHex, 'hex');
  if (bamCu.length !== ketQua.length) {
    return false;
  }
  return timingSafeEqual(bamCu, ketQua);
}
