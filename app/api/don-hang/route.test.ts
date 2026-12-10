/**
 * Ca thử API POST /api/don-hang (bài 3, PR B). Em (Claude) viết sẵn; anh viết route.ts cho tới khi xanh hết.
 * C7, C8 (SĐT +84/+86, PR C): DB lưu SĐT dạng E.164.
 *
 * Cách test gọi API: không cần bật web. Test gọi thẳng hàm POST trong route.ts,
 * đưa vào một Request giống hệt cái trình duyệt gửi, rồi đọc Response trả về.
 * Cần Postgres đang chạy (máy anh: docker compose up -d) và đã chạy npm run db:migrate.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { dongKetNoi, layPool } from '@/db/ket-noi';
import { dongRedis } from '@/lib/redis';
import { POST } from './route';

// Bài 5: API gửi OTP qua Redis → đóng cả Redis để test không treo
afterAll(async () => {
  await dongKetNoi();
  await dongRedis();
});

/** Mốc giờ tròn: "ngày mai + soNgay, lúc gio:00" theo giờ VIỆT NAM (UTC+7), không theo giờ máy */
function moc(soNgay: number, gio: number): string {
  const vn = new Date(Date.now() + 7 * 3600_000); // đọc ngày/giờ VN bằng các hàm getUTC*
  return new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() + 1 + soNgay, gio - 7)).toISOString();
}

/** Đơn B3 của bài 2: Hỏa tốc 8 kg, Quận 7, đồ trắng → 465.000 */
function donB3(): Record<string, unknown> {
  return {
    maGoi: 'hoa-toc',
    kgUoc: 8,
    doTrang: true,
    khuVuc: 'Quận 7',
    gioNhan: moc(0, 9), // ngày mai 9:00
    gioGiao: moc(0, 14), // ngày mai 14:00 (Hỏa tốc cần 4 giờ)
    sdt: '0901234567',
    ghiChu: 'Ca thử C1',
  };
}

/** Gửi body lên API như trình duyệt; body là chuỗi thì gửi nguyên chuỗi (dùng cho ca C6) */
function gui(body: unknown): Promise<Response> {
  return POST(
    new Request('http://localhost/api/don-hang', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

async function demDon(): Promise<number> {
  const kq = await layPool().query('SELECT count(*)::int AS so FROM don_hang');
  return kq.rows[0].so;
}

/** Mã "GM-000012" → 12 */
function soTuMa(maDon: string): number {
  return Number(maDon.slice(3));
}

describe('POST /api/don-hang', () => {
  it('C1: đơn B3 hợp lệ → 201, có mã GM-xxxxxx, DB lưu tong 465.000 + ghi chú', async () => {
    const res = await gui(donB3());
    expect(res.status).toBe(201);
    const kq = await res.json();
    expect(kq.maDon).toMatch(/^GM-\d{6}$/);

    const dong = await layPool().query('SELECT tong, sdt, do_trang, ghi_chu FROM don_hang WHERE id = $1', [soTuMa(kq.maDon)]);
    expect(dong.rows[0]).toEqual({ tong: 465_000, sdt: '+84901234567', do_trang: true, ghi_chu: 'Ca thử C1' });
  });

  it('C7: SĐT +84901234567 → 201, DB lưu +84901234567', async () => {
    const res = await gui({ ...donB3(), sdt: '+84901234567' });
    expect(res.status).toBe(201);
    const dong = await layPool().query('SELECT sdt FROM don_hang WHERE id = $1', [soTuMa((await res.json()).maDon)]);
    expect(dong.rows[0].sdt).toBe('+84901234567');
  });

  it('C8: SĐT Trung Quốc +8613812345678 → 201, lưu nguyên; +86 mà số sai → 400', async () => {
    const res = await gui({ ...donB3(), sdt: '+8613812345678' });
    expect(res.status).toBe(201);
    const dong = await layPool().query('SELECT sdt FROM don_hang WHERE id = $1', [soTuMa((await res.json()).maDon)]);
    expect(dong.rows[0].sdt).toBe('+8613812345678');

    const sai = await gui({ ...donB3(), sdt: '+86123' });
    expect(sai.status).toBe(400);
    expect((await sai.json()).loi).toMatch(/SĐT/);
  });

  it('C2: client gửi kèm tong: 1 → máy chủ bỏ qua, vẫn lưu 465.000', async () => {
    const res = await gui({ ...donB3(), tong: 1, tienGiat: 1 });
    expect(res.status).toBe(201);
    const kq = await res.json();
    const dong = await layPool().query('SELECT tong, tien_giat FROM don_hang WHERE id = $1', [soTuMa(kq.maDon)]);
    expect(dong.rows[0]).toEqual({ tong: 465_000, tien_giat: 360_000 });
  });

  it('C3: thiếu SĐT → 400, câu lỗi tiếng Việt, DB không thêm dòng', async () => {
    const truoc = await demDon();
    const body = donB3();
    delete body.sdt;
    const res = await gui(body);
    expect(res.status).toBe(400);
    expect((await res.json()).loi).toMatch(/SĐT/);
    expect(await demDon()).toBe(truoc);
  });

  it('C4: Ưu tiên ở Quận 7 → 400 "chỉ nhận khu Gần"', async () => {
    const res = await gui({ ...donB3(), maGoi: 'uu-tien' });
    expect(res.status).toBe(400);
    expect((await res.json()).loi).toContain('chỉ nhận khu Gần');
  });

  it('C5: giờ giao sớm hơn số giờ của gói → 400', async () => {
    const res = await gui({ ...donB3(), gioGiao: moc(0, 11) }); // nhận 9:00, giao 11:00, Hỏa tốc cần 4 giờ
    expect(res.status).toBe(400);
    expect((await res.json()).loi).toContain('ít nhất 4 giờ');
  });

  it('C6: body không phải JSON → 400, app không sập', async () => {
    const res = await gui('day-khong-phai-json{');
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).loi).toBe('string');
  });

  it('C10: 2 đơn gửi liền nhau → 2 mã đơn khác nhau', async () => {
    const [a, b] = await Promise.all([gui(donB3()), gui(donB3())]);
    expect([a.status, b.status]).toEqual([201, 201]);
    const [ma1, ma2] = [(await a.json()).maDon, (await b.json()).maDon];
    expect(ma1).not.toBe(ma2);
  });

  // Để CUỐI: ca này cố ý trỏ tới một DB không tồn tại, xong thì trả lại như cũ
  it('C9: Postgres không kết nối được → 503 "Hệ thống đang bận", không lộ lỗi nội bộ', async () => {
    const urlThat = process.env.DATABASE_URL;
    await dongKetNoi(); // bỏ "hồ" kết nối cũ để lần sau tạo hồ mới theo URL sai
    process.env.DATABASE_URL = 'postgres://giatmoi:sai@127.0.0.1:1/giatmoi'; // cổng 1: không có gì chạy
    try {
      const res = await gui(donB3());
      expect(res.status).toBe(503);
      const kq = await res.json();
      expect(kq.loi).toContain('Hệ thống đang bận');
      expect(JSON.stringify(kq)).not.toMatch(/ECONNREFUSED|127\.0\.0\.1|postgres/i);
    } finally {
      await dongKetNoi();
      process.env.DATABASE_URL = urlThat;
    }
  });
});
