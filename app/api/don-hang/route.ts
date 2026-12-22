/**
 * app/api/don-hang/route.ts — API nhận đơn: trình duyệt gửi POST /api/don-hang kèm đơn dạng JSON.
 * Next.js tự nối: file app/api/don-hang/route.ts + hàm tên POST = địa chỉ POST /api/don-hang.
 *
 * Bài 3 PR B — ANH VIẾT phần TODO (tầng 1). Test: app/api/don-hang/route.test.ts (ca C1–C6, C9, C10).
 *
 * Trả về (Response):
 *   201 { maDon: 'GM-000012', tong: 465000 }       — lưu được
 *   400 { loi: '<câu tiếng Việt cho khách>' }      — dữ liệu khách gửi sai
 *   503 { loi: 'Hệ thống đang bận, vui lòng thử lại sau' } — DB lỗi; KHÔNG đưa lỗi gốc cho khách
 */
import { layDb } from '@/db/ket-noi';
import { donHang } from '@/db/schema';
import { chuanHoaSdt } from '@/lib/sdt';
import { kiemGio, tamTinh } from '@/lib/tam-tinh';

// ── Bài 5 PR B — ANH SỬA 2 chỗ (tầng 1), ca thử: app/api/don-hang/otp.test.ts (O1) ──
// Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
// import { guiMa } from '@/lib/otp';
import { guiMa } from '@/lib/otp';
import { ipKhach } from '@/lib/ip-khach';
import { layRedis } from '@/lib/redis';

const GIOI_HAN_DON_IP = 10;
const CUA_SO_DON_GIAY = 15 * 60;
const DO_DAI_GHI_CHU_TOI_DA = 500;

/** Bài 11 (K8b): giới hạn số lần gọi POST /api/don-hang theo IP (10 lần / 15 phút). */
async function gioiHanIpDonHang(headers: Headers): Promise<boolean> {
  const ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() || ipKhach(headers);
  if (!ip) return true;
  const r = await layRedis();
  const khoa = `gh-ip:don-hang:${ip}`;
  const soLan = await r.incr(khoa);
  if (soLan === 1) await r.expire(khoa, CUA_SO_DON_GIAY);
  return soLan <= GIOI_HAN_DON_IP;
}

export async function POST(request: Request): Promise<Response> {
  // Bài 11 (K8b): kiểm giới hạn tần suất theo IP trước khi xử lý đơn
  try {
    const duocPhep = await gioiHanIpDonHang(request.headers);
    if (!duocPhep) {
      return Response.json(
        { loi: 'Bạn gửi quá nhiều yêu cầu đặt đơn, thử lại sau 15 phút' },
        { status: 429 },
      );
    }
  } catch (error) {
    console.error('Lỗi kiểm tra giới hạn IP đặt đơn:', error);
  }
  // TODO 1: đọc body JSON. Không đọc được (không phải JSON) → 400 (ca C6)
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ loi: 'Dữ liệu gửi sai (không phải JSON)' }, { status: 400 });
  }
  // TODO 2: kiểm SĐT; thiếu hoặc sai → 400, câu lỗi có chữ "SĐT" (ca C3)
  // PR C: nhận "+84…"/"+86…" (form gửi E.164) hoặc "0…" (coi là +84); lưu dạng E.164 (ca C7, C8)
  const sdt = typeof body.sdt === 'string' ? chuanHoaSdt(body.sdt) : null;
  if (!sdt) {
    return Response.json({ loi: 'SĐT không hợp lệ' }, { status: 400 });
  }
  // Bài 11 (K7c): chặn ghiChu sai kiểu hoặc quá 500 ký tự để tránh bơm rác vào DB
  let ghiChuSach: string | undefined;
  if (body.ghiChu !== undefined && body.ghiChu !== null) {
    if (typeof body.ghiChu !== 'string') {
      return Response.json({ loi: 'Ghi chú không hợp lệ' }, { status: 400 });
    }
    if (body.ghiChu.length > DO_DAI_GHI_CHU_TOI_DA) {
      return Response.json(
        { loi: `Ghi chú tối đa ${DO_DAI_GHI_CHU_TOI_DA} ký tự` },
        { status: 400 },
      );
    }
    ghiChuSach = body.ghiChu;
  }
  // TODO 3: kiểm giờ bằng kiemGio(...) và tính tiền bằng tamTinh(...).
  //         Hai hàm này ném Error khi sai → bắt lại, trả 400 kèm đúng câu lỗi của nó (ca C4, C5).
  //         Tiền lưu vào DB PHẢI lấy từ tamTinh, không lấy số client gửi (ca C2).
  try {
    kiemGio(new Date(body.gioNhan), new Date(body.gioGiao), body.maGoi, new Date());
    const ketQua = tamTinh({
      maGoi: body.maGoi,
      kgUoc: body.kgUoc,
      khuVuc: body.khuVuc,
      doTrang: body.doTrang,
    });
  // TODO 4: INSERT vào bảng don_hang, lấy lại id Postgres vừa cấp (ca C1, C10).
  //         DB lỗi → 503 'Hệ thống đang bận, vui lòng thử lại sau' (ca C9). Ghi lỗi gốc ra console.error cho mình xem.
    try {
      const db = await layDb();
      // TODO e1 (bài 5): thêm trangThai: 'cho-xac-thuc' vào values(...) bên dưới.
      //   Đơn khách chưa nhập OTP thì nhân viên chưa thấy ở /quan-tri (O1); nhập đúng OTP → 'moi' (API xac-nhan).
      const ketQuaInsert = await db.insert(donHang).values({
        sdt,
        maGoi: body.maGoi,
        kgUoc: body.kgUoc,
        khuVuc: body.khuVuc,
        doTrang: body.doTrang,
        ghiChu: ghiChuSach,
        kgTinh: ketQua.kgTinh,
        tienGiat: ketQua.tienGiat,
        phuPhi: ketQua.phuPhi,
        phiGiao: ketQua.phiGiao,
        tong: ketQua.tong,
        gioNhan: new Date(body.gioNhan),
        gioGiao: new Date(body.gioGiao),
        trangThai: 'cho-xac-thuc',
      }).returning({ id: donHang.id });
      // TODO e2 (bài 5): sau khi INSERT xong, gửi OTP: await guiMa(sdt) — bọc try/catch RIÊNG:
      //   gửi lỗi (Redis tắt) hoặc quá 3 lần ({ ok: false }) vẫn trả 201 như cũ — đơn đã lưu, khách bấm "Gửi lại mã".
      //   Lỗi thì console.error cho mình xem. Không đưa mã vào response (mã chỉ đi theo SMS).
      try {
        const kqGui = await guiMa(sdt);
        if (!kqGui.ok) {
          console.error(`Quá 3 lần gửi mã OTP cho ${sdt} trong 15 phút`);
        }
      } catch (error) {
        console.error(`Lỗi khi gửi mã OTP cho ${sdt}:`, error);
      }
      // TODO 5: trả 201 { maDon, tong }, maDon = 'GM-' + id đệm đủ 6 chữ số (12 → 'GM-000012')
      const idMoi = ketQuaInsert[0].id;
      const maDon = `GM-${idMoi.toString().padStart(6, '0')}`;
      return Response.json({ maDon, tong: ketQua.tong }, { status: 201 });
    } catch (error) {
      console.error('DB error:', error);
      return Response.json({ loi: 'Hệ thống đang bận, vui lòng thử lại sau' }, { status: 503 });
    }
  } catch (error) {
    return Response.json({ loi: error instanceof Error ? error.message : 'Dữ liệu gửi sai' }, { status: 400 });
  }
} 
