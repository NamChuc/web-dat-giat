/**
 * Ca O1 (bài 5, PR B): POST /api/don-hang lưu đơn ở trạng thái 'cho-xac-thuc' rồi gửi OTP cho SĐT của đơn.
 * Em (Claude) viết sẵn; anh sửa app/api/don-hang/route.ts (TODO e1, e2) cho tới khi xanh.
 * Tách file riêng để không đụng thứ tự các ca C1–C10 (C9 phải chạy cuối file route.test.ts).
 * Cần Postgres + Redis đang chạy.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dongKetNoi, layPool } from '@/db/ket-noi';
import { dongRedis, layRedis } from '@/lib/redis';
import { docSmsGia } from '@/lib/sms-gia';
import { khoaOtp } from '@/lib/otp';
import { layDanhSachDon } from '@/lib/don-quan-tri';
import { POST } from './route';

const sdt = `+8490${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;
beforeAll(() => {
  process.env.OTP_BI_MAT ??= 'bi-mat-chi-de-test';
});
afterAll(async () => {
  await layPool().query('DELETE FROM don_hang WHERE sdt = $1', [sdt]);
  await dongRedis();
  await dongKetNoi();
});

/** Mốc giờ tròn theo giờ VIỆT NAM (giống route.test.ts) */
function moc(soNgay: number, gio: number): string {
  const vn = new Date(Date.now() + 7 * 3600_000);
  return new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() + 1 + soNgay, gio - 7)).toISOString();
}

describe('O1: đặt đơn → chờ OTP', () => {
  it('201; DB trang_thai = cho-xac-thuc; quản trị KHÔNG thấy; SMS có mã 6 số; body không chứa mã', async () => {
    const res = await POST(
      new Request('http://localhost/api/don-hang', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maGoi: 'hoa-toc', kgUoc: 8, doTrang: true, khuVuc: 'Quận 7',
          gioNhan: moc(0, 9), gioGiao: moc(0, 14), sdt, ghiChu: 'Ca thử O1',
        }),
      }),
    );
    expect(res.status).toBe(201);
    const kq = await res.json();
    const id = Number(String(kq.maDon).slice(3));

    const dong = await layPool().query('SELECT trang_thai FROM don_hang WHERE id = $1', [id]);
    expect(dong.rows[0].trang_thai).toBe('cho-xac-thuc');
    expect((await layDanhSachDon()).some((d) => d.id === id)).toBe(false);

    const tin = (await docSmsGia()).find((t) => t.sdt === sdt);
    const ma = tin?.noiDung.match(/\b\d{6}\b/)?.[0];
    expect(ma).toBeTruthy();
    expect(JSON.stringify(kq)).not.toContain(ma!);
    expect(await (await layRedis()).exists(khoaOtp(sdt))).toBe(1);
  });
});
