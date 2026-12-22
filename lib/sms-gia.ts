/**
 * lib/sms-gia.ts — SMS GIẢ (bài 5). Chưa gửi SMS thật (để bài 8). Tầng 3.
 * Máy dev: ghi log server + lưu 20 tin gần nhất vào Redis `sms-gia` để trang /dev/sms hiện ra.
 * Bản chạy thật (NODE_ENV=production): KHÔNG lưu, KHÔNG in mã ra log (log thật có thể bị nhiều người đọc).
 * Bài 8 thay thân hàm ghiSmsGia bằng lệnh gọi nhà mạng; nơi gọi (lib/otp.ts) không phải sửa.
 */
import { layRedis } from '@/lib/redis';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export const KHOA_SMS_GIA = 'sms-gia';
export const SO_TIN_GIU = 20;

export type TinSms = { sdt: string; noiDung: string; luc: string };

export async function ghiSmsGia(sdt: string, noiDung: string): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    let choPhepLogHoc = process.env.CHO_PHEP_LOG_OTP_HOC === '1';
    if (!choPhepLogHoc) {
      try {
        choPhepLogHoc = (getCloudflareContext().env as { CHO_PHEP_LOG_OTP_HOC?: string }).CHO_PHEP_LOG_OTP_HOC === '1';
      } catch {
        // ngoài Workers
      }
    }
    if (choPhepLogHoc) {
      console.log(`[SMS GIẢ HỌC] → ${sdt}: ${noiDung}`);
    } else {
      console.warn(`[SMS GIẢ] chưa có nhà mạng → không gửi được tin cho ${sdt}`);
    }
    return;
  }
  console.log(`[SMS GIẢ] → ${sdt}: ${noiDung}`);
  const r = await layRedis();
  const tin: TinSms = { sdt, noiDung, luc: new Date().toISOString() };
  await r.lPush(KHOA_SMS_GIA, JSON.stringify(tin));
  await r.lTrim(KHOA_SMS_GIA, 0, SO_TIN_GIU - 1);
}

/** Tin mới nhất trước */
export async function docSmsGia(): Promise<TinSms[]> {
  const r = await layRedis();
  return (await r.lRange(KHOA_SMS_GIA, 0, SO_TIN_GIU - 1)).map((s) => JSON.parse(s) as TinSms);
}
